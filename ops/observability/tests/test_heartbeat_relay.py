import importlib.util
import unittest
from pathlib import Path
from unittest.mock import patch


spec = importlib.util.spec_from_file_location(
    "heartbeat_relay", Path(__file__).resolve().parents[1] / "heartbeat-relay.py"
)
relay = importlib.util.module_from_spec(spec)
spec.loader.exec_module(relay)

PING_PATH = "/12345678-1234-1234-1234-123456789abc"
PING_URL = "https://hc-ping.com" + PING_PATH


class HeartbeatRelayTest(unittest.TestCase):
    def test_only_the_plain_https_uuid_ping_url_is_accepted(self):
        self.assertEqual(relay.ping_path(PING_URL), PING_PATH)
        for url in ("", PING_URL + "/fail", PING_URL + "?key=value", PING_URL + "\n",
                    PING_URL.replace("https:", "http:"), "https://hc-ping.com.invalid" + PING_PATH):
            with self.subTest(url=url), self.assertRaises(ValueError) as error:
                relay.ping_path(url)
            self.assertNotIn(PING_PATH, str(error.exception))

    @patch.object(relay, "HTTPSConnection")
    def test_ping_sends_no_body_and_accepts_only_success(self, connect):
        connection = connect.return_value
        for status in (200, 204, 302, 404, 500):
            with self.subTest(status=status):
                connection.reset_mock()
                connection.getresponse.return_value.status = status
                self.assertEqual(relay.ping(PING_PATH), status in (200, 204))
                connect.assert_called_with("hc-ping.com", timeout=5)
                connection.request.assert_called_once_with("GET", PING_PATH)
                connection.close.assert_called_once()

    @patch.object(relay, "HTTPSConnection")
    def test_network_error_is_reported_without_exposing_details(self, connect):
        connection = connect.return_value
        connection.request.side_effect = OSError(PING_URL)
        self.assertFalse(relay.ping(PING_PATH))
        connection.close.assert_called_once()
