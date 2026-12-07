package booking

import (
	"regexp"
	"strings"
)

// Indian mobile numbers: 10 digits starting with 6, 7, 8 or 9.
var indianMobilePattern = regexp.MustCompile(`^[6-9][0-9]{9}$`)

// NormalizePhone turns "+91 98765 43210", "098765 43210" or "9876543210" into "9876543210",
// so the same number typed differently always finds the same bookings.
// Mirrors frontend/src/lib/phone.ts.
func NormalizePhone(input string) string {
	var b strings.Builder
	for _, r := range input {
		if r >= '0' && r <= '9' {
			b.WriteRune(r)
		}
	}
	digits := b.String()
	switch {
	case len(digits) == 12 && strings.HasPrefix(digits, "91"):
		return digits[2:]
	case len(digits) == 11 && strings.HasPrefix(digits, "0"):
		return digits[1:]
	}
	return digits
}

// IsValidPhone reports whether input is a valid Indian mobile number in any common format.
func IsValidPhone(input string) bool {
	return indianMobilePattern.MatchString(NormalizePhone(input))
}
