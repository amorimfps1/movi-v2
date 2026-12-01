from datetime import date
from decimal import Decimal
from uuid import uuid4

from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from core.models import ClassGroup, Instructor, Modality, Person, User
from .contracts import generate, terms
from .models import Enrollment, InstructorPayoutAgreement, Payment, PaymentRefund


@override_settings(PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher'])
class PayoutBasisTests(APITestCase):
    def setUp(self):
        self.coordinator = User.objects.create_user(email='repasse@example.test', roles=['coordinator'], access_status='approved')
        self.client.force_authenticate(self.coordinator)
        self.start = date(2026, 1, 1)
        self.modality = Modality.objects.create(name='Dança', default_price='100.00',
            price_category=1, enrollment_fee_kind='standard')
        self.instructor = Instructor.objects.create(name='Instrutora')
        self.group = ClassGroup.objects.create(name='Turma', modality=self.modality, instructor=self.instructor,
            weekdays=[0], start_time='09:00', end_time='10:00', capacity=10, room='Sala')
        self.enrollment = Enrollment.objects.create(student=Person.objects.create(name='Pessoa de teste'),
            class_group=self.group, start_date=self.start, plan='quarterly', payment_method='card', installments=3,
            **terms(self.group, self.start, 'quarterly', False, 'card', 3))
        generate(self.enrollment, self.coordinator)
        self.charge = self.enrollment.charges.get(idempotency_key=f'contract:{self.enrollment.pk}:installment:1')
        self.payment = Payment.objects.create(charge=self.charge, actor=self.coordinator,
            amount='100.01', method='pix', paid_on=date(2026, 4, 10), request_key=uuid4())
        self.agreement = self.create_agreement()
        self.url = f'/api/payments/{self.payment.pk}/payout-basis/'

    def create_agreement(self, **changes):
        fields = dict(instructor=self.instructor, modality=self.modality, effective_from=self.start,
            effective_until=self.enrollment.end_date, percentage='30.00', allocation_method='equal_months',
            reason='Acordo de teste', actor=self.coordinator)
        return InstructorPayoutAgreement.objects.create(**(fields | changes))

    def refund(self, amount):
        return PaymentRefund.objects.create(payment=self.payment, amount=amount, refunded_on=date(2026, 5, 1),
            method='pix', reason='Devolução de teste', actor=self.coordinator, request_key=uuid4())

    def test_links_to_original_contract_period_before_an_agreement_is_selected(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['enrollment'], self.enrollment.pk)
        self.assertEqual(response.data['charge'], self.charge.pk)
        self.assertEqual(response.data['coverage_status'], 'linked')
        self.assertEqual((response.data['service_start'], response.data['service_end']), ('2026-01-01', '2026-03-31'))
        self.assertEqual([item['id'] for item in response.data['agreements']], [self.agreement.pk])
        self.assertIsNone(response.data['selected_agreement'])
        self.assertEqual(response.data['months'], [])

    def test_agreement_allocates_late_receipt_and_refunds_in_the_service_months(self):
        self.refund('10.00')
        response = self.client.get(self.url, {'agreement': self.agreement.pk})
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['selected_agreement'], self.agreement.pk)
        self.assertEqual(response.data['months'], [
            {'month': '2026-01-01', 'received': '33.34', 'refunded': '3.34', 'net': '30.00', 'paid_after_month': True},
            {'month': '2026-02-01', 'received': '33.34', 'refunded': '3.33', 'net': '30.01', 'paid_after_month': True},
            {'month': '2026-03-01', 'received': '33.33', 'refunded': '3.33', 'net': '30.00', 'paid_after_month': True},
        ])

    def test_day_based_method_and_full_refund_preserve_monthly_cents(self):
        self.agreement.allocation_method = 'calendar_days'
        self.agreement.save(update_fields=['allocation_method'])
        self.refund('100.01')
        response = self.client.get(self.url, {'agreement': self.agreement.pk})
        self.assertEqual(response.status_code, 200, response.data)
        rows = response.data['months']
        self.assertEqual([row['received'] for row in rows], ['34.45', '31.11', '34.45'])
        self.assertEqual([row['refunded'] for row in rows], [row['received'] for row in rows])
        self.assertEqual([row['net'] for row in rows], ['0.00'] * 3)

    def test_tiny_refund_cannot_exceed_the_received_amount_in_any_month(self):
        self.payment.amount = Decimal('0.02')
        self.payment.save(update_fields=['amount'])
        self.refund('0.01')
        response = self.client.get(self.url, {'agreement': self.agreement.pk})
        self.assertEqual(response.status_code, 200, response.data)
        rows = response.data['months']
        self.assertTrue(all(Decimal(row['refunded']) <= Decimal(row['received']) for row in rows))
        self.assertEqual(sum(Decimal(row['net']) for row in rows), Decimal('0.01'))

    def test_legacy_contracts_and_divergent_charges_need_review(self):
        self.charge.amount = Decimal('200.00')
        self.charge.save(update_fields=['amount'])
        response = self.client.get(self.url, {'agreement': self.agreement.pk})
        self.assertEqual(response.data['reason'], 'schedule_mismatch')
        self.assertEqual(response.data['months'], [])
        self.enrollment.contract_version = 0
        self.enrollment.save(update_fields=['contract_version'])
        response = self.client.get(self.url)
        self.assertEqual(response.data['coverage_status'], 'review')
        self.assertEqual(response.data['reason'], 'unknown_coverage')
        self.assertIsNone(response.data['service_start'])

    def test_cancellation_and_inconsistent_refunds_do_not_produce_values(self):
        self.enrollment.cancelled_on = date(2026, 2, 1)
        self.enrollment.administrative_status = 'cancelled'
        self.enrollment.save(update_fields=['cancelled_on', 'administrative_status'])
        response = self.client.get(self.url, {'agreement': self.agreement.pk})
        self.assertEqual(response.data['reason'], 'cancelled_coverage')
        self.assertEqual(response.data['months'], [])
        self.enrollment.cancelled_on = None
        self.enrollment.administrative_status = 'regular'
        self.enrollment.save(update_fields=['cancelled_on', 'administrative_status'])
        self.refund('101.00')
        response = self.client.get(self.url, {'agreement': self.agreement.pk})
        self.assertEqual(response.data['reason'], 'refund_mismatch')
        self.assertEqual(response.data['months'], [])

    def test_fees_and_invalidated_receipts_are_excluded(self):
        fee = self.enrollment.charges.get(category='enrollment_fee')
        fee_payment = Payment.objects.create(charge=fee, actor=self.coordinator,
            amount=fee.amount, method='pix', paid_on=self.start)
        self.assertEqual(self.client.get(f'/api/payments/{fee_payment.pk}/payout-basis/').data['reason'], 'outside_basis')
        self.payment.voided_at = timezone.now()
        self.payment.voided_by = self.coordinator
        self.payment.void_reason = 'Lançamento incorreto'
        self.payment.save(update_fields=['voided_at', 'voided_by', 'void_reason'])
        response = self.client.get(self.url)
        self.assertEqual(response.data['coverage_status'], 'excluded')
        self.assertEqual(response.data['reason'], 'payment_voided')

    def test_rejects_agreements_with_incompatible_dates_modality_or_invalidation(self):
        other = Modality.objects.create(name='Outra modalidade', default_price='100.00')
        incompatible = [
            self.create_agreement(effective_from=date(2026, 2, 1)),
            self.create_agreement(modality=other),
            self.create_agreement(voided_at=timezone.now(), voided_by=self.coordinator, void_reason='Corrigido'),
        ]
        for agreement in incompatible:
            with self.subTest(agreement=agreement.pk):
                self.assertEqual(self.client.get(self.url, {'agreement': agreement.pk}).status_code, 400)

    def test_secretary_cannot_view_basis_even_with_access_to_the_payment(self):
        secretary = User.objects.create_user(email='secretaria@example.test', roles=['secretary'], access_status='approved')
        self.client.force_authenticate(secretary)
        self.assertEqual(self.client.get(f'/api/payments/{self.payment.pk}/').status_code, 200)
        self.assertEqual(self.client.get(self.url).status_code, 403)
