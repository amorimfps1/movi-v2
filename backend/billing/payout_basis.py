from calendar import monthrange
from decimal import Decimal, InvalidOperation

from .payout_allocation import allocate_received, allocate_refunded


def payout_coverage(payment):
    """Identify coverage from the stored contract schedule, with explicit review states."""
    charge = payment.charge
    enrollment = charge.enrollment
    if payment.voided_at:
        return 'excluded', 'payment_voided', 'O lançamento foi invalidado.'
    if charge.category != 'tuition' or enrollment.kind != 'regular':
        return 'excluded', 'outside_basis', 'A base considera recebimentos de mensalidades de contratos regulares.'
    if enrollment.contract_version != 1 or not enrollment.end_date or enrollment.end_date < enrollment.start_date:
        return 'review', 'unknown_coverage', 'Este contrato exige conferência do período de prestação.'
    if not _has_contract_installment(charge, enrollment):
        return 'review', 'schedule_mismatch', 'Confira se a cobrança corresponde ao cronograma original do contrato.'
    cancelled_on = enrollment.cancelled_on
    cancellation_unknown = enrollment.administrative_status == 'cancelled' and cancelled_on is None
    cancellation_in_period = cancelled_on is not None and cancelled_on <= enrollment.end_date
    if charge.cancelled_on or cancellation_unknown or cancellation_in_period:
        return 'review', 'cancelled_coverage', 'Confira a cobertura e os valores de serviço prestado após o registro de cancelamento.'
    return 'linked', None, None


def _has_contract_installment(charge, enrollment):
    if not charge.idempotency_key or not isinstance(enrollment.schedule, list):
        return False
    prefix = f'contract:{enrollment.pk}:'
    if not charge.idempotency_key.startswith(prefix):
        return False
    key = charge.idempotency_key.removeprefix(prefix)
    matches = [row for row in enrollment.schedule if isinstance(row, dict) and row.get('key') == key]
    if len(matches) != 1:
        return False
    installment = matches[0]
    try:
        expected_amount = Decimal(str(installment.get('amount')))
    except InvalidOperation:
        return False
    return (installment.get('category') == charge.category and expected_amount.is_finite()
            and expected_amount == charge.amount and installment.get('due_date') == charge.due_date.isoformat())


def preview_payment_allocation(payment, agreement, refund_total):
    enrollment = payment.charge.enrollment
    received = allocate_received(payment.amount, enrollment.start_date, enrollment.end_date, agreement.allocation_method)
    returned = allocate_refunded(refund_total, received)
    return [
        {
            'month': month,
            'received': amount,
            'refunded': returned[month],
            'net': amount - returned[month],
            'paid_after_month': payment.paid_on > month.replace(day=monthrange(month.year, month.month)[1]),
        }
        for month, amount in received.items()
    ]
