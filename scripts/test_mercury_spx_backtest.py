"""Run with python -m unittest discover -s scripts -p test_mercury_spx_backtest.py."""
from datetime import date
from unittest import TestCase
from unittest.mock import patch

import mercury_spx_backtest as backtest


class SessionCoverageTest(TestCase):
    def setUp(self):
        self.fri = date(2026, 12, 4)
        self.sun = date(2026, 12, 6)
        self.mon = date(2026, 12, 7)
        self.tue = date(2026, 12, 8)
        self.rows = [(self.fri, 100), (self.mon, 110), (self.tue, 99)]
        context = patch.object(backtest, "START_CLOSE", self.fri)
        context.start()
        self.addCleanup(context.stop)

    def test_missing_middle_session_is_not_a_single_daily_return(self):
        with self.assertRaisesRegex(ValueError, "missing=.*2026, 12, 7"):
            backtest.validated_closes(self.rows[::2], self.tue)

    def test_weekend_gap_is_valid(self):
        checked, receipt = backtest.validated_closes(self.rows, self.tue)
        self.assertEqual(checked, self.rows)
        self.assertEqual(receipt["validated_closes_including_prior"], 3)

    def test_known_sunday_duplicate_only(self):
        checked, receipt = backtest.validated_closes(self.rows + [(self.sun, 100)], self.tue)
        self.assertEqual(checked, self.rows)
        self.assertEqual(len(receipt["known_corrections"]), 1)
        with self.assertRaisesRegex(ValueError, "extra=.*2026, 12, 6"):
            backtest.validated_closes(self.rows + [(self.sun, 105)], self.tue)
