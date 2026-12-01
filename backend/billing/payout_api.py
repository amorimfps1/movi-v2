from decimal import Decimal

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import mixins, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from core.audit import record
from core.models import OperationLock, User
from core.permissions import IsCoordinator, IsInternal, is_internal
from core.serializers import ReasonSerializer
from .models import InstructorPayoutAgreement, Payment
from .payout_basis import payout_coverage, preview_payment_allocation


class PayoutAgreementSerializer(serializers.ModelSerializer):
    instructor_name = serializers.CharField(source='instructor.name', read_only=True)
    modality_name = serializers.CharField(source='modality.name', read_only=True)

    class Meta:
        model = InstructorPayoutAgreement
        fields = ['id', 'instructor', 'instructor_name', 'modality', 'modality_name', 'effective_from',
                  'effective_until', 'percentage', 'allocation_method', 'reason', 'actor', 'created_at', 'voided_at', 'voided_by', 'void_reason']
        read_only_fields = ['id', 'instructor_name', 'modality_name', 'actor', 'created_at', 'voided_at', 'voided_by', 'void_reason']

    def validate_percentage(self, value):
        if value < 0 or value > 100:
            raise serializers.ValidationError('Informe um percentual entre 0 e 100.')
        return value

    def validate(self, attrs):
        if attrs['effective_until'] < attrs['effective_from']:
            raise serializers.ValidationError({'effective_until': 'A vigência final deve ser igual ou posterior ao início.'})
        return attrs


class PayoutAgreementViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsInternal, IsCoordinator]
    serializer_class = PayoutAgreementSerializer
    queryset = InstructorPayoutAgreement.objects.select_related('instructor', 'modality').all()
    filterset_fields = ['instructor', 'modality']

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return self.queryset.none()
        if 'coordinator' not in self.request.user.roles:
            raise PermissionDenied('Somente a Coordenação pode consultar acordos de repasse.')
        return super().get_queryset()

    @transaction.atomic
    def perform_create(self, serializer):
        actor = User.objects.select_for_update().get(pk=self.request.user.pk)
        if not is_internal(actor) or 'coordinator' not in actor.roles:
            raise PermissionDenied('Somente a Coordenação pode registrar acordos de repasse.')
        OperationLock.objects.get_or_create(key='payout-agreements')
        OperationLock.objects.select_for_update().get(key='payout-agreements')
        data = serializer.validated_data
        if InstructorPayoutAgreement.objects.filter(instructor=data['instructor'], modality=data['modality'], voided_at__isnull=True,
            effective_from__lte=data['effective_until'], effective_until__gte=data['effective_from']).exists():
            raise ValidationError('Já existe acordo de repasse nesta vigência para o instrutor e modalidade.')
        agreement = serializer.save(actor=actor)
        record(actor, 'payout.agreement.created', agreement, reason=agreement.reason,
               metadata={'instructor': agreement.instructor_id, 'modality': agreement.modality_id,
                         'effective_from': agreement.effective_from.isoformat(), 'effective_until': agreement.effective_until.isoformat(),
                         'percentage': str(agreement.percentage), 'allocation_method': agreement.allocation_method})

    @extend_schema(request=ReasonSerializer, responses=PayoutAgreementSerializer)
    @action(detail=True, methods=['post'])
    @transaction.atomic
    def void(self, request, pk=None):
        self.get_object()
        data = ReasonSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        actor = User.objects.select_for_update().get(pk=request.user.pk)
        if not is_internal(actor) or 'coordinator' not in actor.roles:
            raise PermissionDenied('Somente a Coordenação pode invalidar acordos de repasse.')
        OperationLock.objects.get_or_create(key='payout-agreements')
        OperationLock.objects.select_for_update().get(key='payout-agreements')
        agreement = InstructorPayoutAgreement.objects.select_for_update().get(pk=pk)
        if agreement.voided_at:
            raise ValidationError('Este acordo já foi invalidado.')
        agreement.voided_at, agreement.voided_by, agreement.void_reason = timezone.now(), actor, data.validated_data['reason']
        agreement.save(update_fields=['voided_at', 'voided_by', 'void_reason'])
        record(actor, 'payout.agreement.voided', agreement, reason=agreement.void_reason)
        return Response(self.get_serializer(agreement).data)


class PayoutBasisQuerySerializer(serializers.Serializer):
    agreement = serializers.IntegerField(min_value=1, required=False)


class PayoutBasisAgreementSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    instructor_name = serializers.CharField(source='instructor.name')
    effective_from = serializers.DateField()
    effective_until = serializers.DateField()
    allocation_method = serializers.ChoiceField(choices=InstructorPayoutAgreement._meta.get_field('allocation_method').choices)


class PayoutBasisMonthSerializer(serializers.Serializer):
    month = serializers.DateField()
    received = serializers.DecimalField(max_digits=12, decimal_places=2)
    refunded = serializers.DecimalField(max_digits=12, decimal_places=2)
    net = serializers.DecimalField(max_digits=12, decimal_places=2)
    paid_after_month = serializers.BooleanField()


class PayoutBasisSerializer(serializers.Serializer):
    payment = serializers.IntegerField()
    charge = serializers.IntegerField()
    enrollment = serializers.IntegerField()
    coverage_status = serializers.ChoiceField(choices=['linked', 'review', 'excluded'])
    reason = serializers.CharField(allow_null=True)
    message = serializers.CharField(allow_null=True)
    service_start = serializers.DateField(allow_null=True)
    service_end = serializers.DateField(allow_null=True)
    agreements = PayoutBasisAgreementSerializer(many=True)
    selected_agreement = serializers.IntegerField(allow_null=True)
    months = PayoutBasisMonthSerializer(many=True)


class PayoutBasisView(APIView):
    permission_classes = [IsInternal, IsCoordinator]

    @extend_schema(parameters=[PayoutBasisQuerySerializer], responses=PayoutBasisSerializer)
    def get(self, request, pk):
        params = PayoutBasisQuerySerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        payment = get_object_or_404(
            Payment.objects.select_related('charge__enrollment__class_group').prefetch_related('refunds'), pk=pk,
        )
        enrollment = payment.charge.enrollment
        status, reason, message = payout_coverage(payment)
        refund_total = sum((refund.amount for refund in payment.refunds.all()), Decimal('0.00'))
        if status == 'linked' and refund_total > payment.amount:
            status, reason, message = 'review', 'refund_mismatch', 'Confira o total devolvido deste recebimento.'
        result = {
            'payment': payment.pk, 'charge': payment.charge_id, 'enrollment': enrollment.pk,
            'coverage_status': status, 'reason': reason, 'message': message,
            'service_start': None, 'service_end': None, 'agreements': [], 'selected_agreement': None, 'months': [],
        }
        if status == 'linked':
            agreements = list(InstructorPayoutAgreement.objects.filter(
                modality_id=enrollment.class_group.modality_id, voided_at__isnull=True,
                effective_from__lte=enrollment.start_date, effective_until__gte=enrollment.end_date,
            ).select_related('instructor').order_by('instructor__name', 'pk'))
            result.update(service_start=enrollment.start_date, service_end=enrollment.end_date, agreements=agreements)
            agreement_id = params.validated_data.get('agreement')
            if agreement_id is not None:
                agreement = next((item for item in agreements if item.pk == agreement_id), None)
                if agreement is None:
                    raise ValidationError({'agreement': 'Selecione um acordo válido da modalidade que cubra toda a vigência.'})
                try:
                    months = preview_payment_allocation(payment, agreement, refund_total)
                except ValueError as error:
                    raise ValidationError({'agreement': str(error)}) from error
                result.update(selected_agreement=agreement.pk, months=months)
        return Response(PayoutBasisSerializer(result).data)
