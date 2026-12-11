from types import SimpleNamespace

from makarios_core.whatsapp import add_plus


class Message(SimpleNamespace):
    def get(self, key):
        return getattr(self, "from_", None) if key == "from" else None

    def set(self, key, value):
        self.from_ = value


def test_adds_the_plus_to_an_incoming_sender():
    doc = Message(type="Incoming", from_="233244000111")
    add_plus(doc)
    assert doc.from_ == "+233244000111"


def test_leaves_a_sender_that_already_has_one():
    doc = Message(type="Incoming", from_="+233244000111")
    add_plus(doc)
    assert doc.from_ == "+233244000111"


def test_leaves_outgoing_messages_alone():
    doc = Message(type="Outgoing", from_="233244000111")
    add_plus(doc)
    assert doc.from_ == "233244000111"
