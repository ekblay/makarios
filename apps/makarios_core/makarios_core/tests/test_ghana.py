import json

from makarios_core import ghana, paystack
from makarios_core.kamra_setup import with_options


def test_mobile_money_goes_before_other():
    assert with_options("Cash\nCard\nOther", {"Mobile Money"}) == "Cash\nCard\nMobile Money\nOther"


def test_adding_it_twice_changes_nothing():
    once = with_options("Cash\nOther", {"Mobile Money"})
    assert with_options(once, {"Mobile Money"}) == once


def test_the_pack_offers_mobile_money_and_paystack():
    assert "Mobile Money" in ghana.PAYMENT_MODES and "Mobile Money" in ghana.INSTANT_PAYMENT_MODES
    assert ghana.PAYMENT_GATEWAYS == ["Paystack"]
    assert ghana.payment_provider("Paystack") is paystack


def test_amounts_go_to_paystack_in_pesewas():
    body = paystack.initialize_body(amount=377.5, currency="GHS", reference="F-1", customer={}, notes={"folio": "F-1"}, description="Deposit")
    assert body["amount"] == 37750
    assert body["email"].endswith("@guest.invalid")
    assert body["metadata"]["folio"] == "F-1"


def test_a_guest_email_is_used_when_there_is_one():
    body = paystack.initialize_body(amount=1, currency="GHS", reference="F-1", customer={"email": "a@b.test"}, notes={}, description="x")
    assert body["email"] == "a@b.test"


class Settings:
    def get_password(self, field, raise_exception=True):
        return "sk_test_x"


def paid_event(folio="FOLIO-1", reference="FOLIO-1-abc", amount=15000):
    return json.dumps({"event": "charge.success", "data": {"reference": reference, "amount": amount, "metadata": {"folio": folio}}}).encode()


def test_a_signed_payment_is_read():
    payload = paid_event()
    headers = {"x-paystack-signature": paystack.signature("sk_test_x", payload)}
    assert paystack.verify_webhook(Settings(), payload, headers) == {"link_id": "FOLIO-1-abc", "amount": 150.0}
    assert paystack.webhook_folio(payload) == "FOLIO-1"


def test_a_wrongly_signed_payment_is_refused():
    try:
        paystack.verify_webhook(Settings(), paid_event(), {"x-paystack-signature": "0" * 128})
    except Exception:
        return
    raise AssertionError("a wrong signature was accepted")


def test_other_events_are_ignored():
    assert paystack.webhook_folio(json.dumps({"event": "charge.failed", "data": {}}).encode()) is None
