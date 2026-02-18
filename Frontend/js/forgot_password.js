tailwind.config = {
    darkMode: "class",
    theme: {
        extend: {
            colors: {
                "primary": "#135bec",
                "background-light": "#f6f6f8",
                "background-dark": "#101622",
            },
            fontFamily: {
                "display": ["Inter", "sans-serif"]
            },
            borderRadius: {
                "DEFAULT": "0.25rem",
                "lg": "0.5rem",
                "xl": "0.75rem",
                "2xl": "1rem",
                "3xl": "1.5rem",
                "4xl": "2rem",
                "full": "9999px"
            },
        },
    },
};

async function handleAction() {
    const emailInput = document.getElementById('email');
    const otpContainer = document.getElementById('otp-container');
    const passwordContainer = document.getElementById('password-container');
    const btnText = document.getElementById('btn-text');
    const btnIcon = document.getElementById('btn-icon');
    const actionBtn = document.getElementById('action-btn');

    // Step 1: Send OTP
    if (otpContainer.classList.contains('hidden') && passwordContainer.classList.contains('hidden')) {
        const email = emailInput.value;
        if (email) {
            actionBtn.disabled = true;
            btnText.innerText = "Sending...";
            try {
                const response = await fetch('/send_otp', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: email })
                });
                const data = await response.json();
                if (data.success) {
                    otpContainer.classList.remove('hidden');
                    emailInput.setAttribute('readonly', 'true');
                    emailInput.classList.add('opacity-70', 'cursor-not-allowed');
                    btnText.innerText = "Verify OTP";
                    btnIcon.innerText = "check_circle";
                    alert("OTP sent to your email!");
                } else {
                    alert(data.message || "Failed to send OTP");
                    btnText.innerText = "Send OTP";
                }
            } catch (error) {
                console.error('Error:', error);
                alert("An error occurred while sending OTP");
                btnText.innerText = "Send OTP";
            } finally {
                actionBtn.disabled = false;
            }
        } else {
            alert("Please enter your email address");
        }
    }
    // Step 2: Verify OTP
    else if (!otpContainer.classList.contains('hidden') && passwordContainer.classList.contains('hidden')) {
        const otpInput = document.getElementById('otp');
        const otp = otpInput.value;

        actionBtn.disabled = true;
        btnText.innerText = "Verifying...";
        try {
            const response = await fetch('/verify_otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ otp: otp })
            });
            const data = await response.json();
            if (data.success) {
                // OTP Verified, show password fields
                passwordContainer.classList.remove('hidden');
                otpInput.setAttribute('readonly', 'true');
                otpInput.classList.add('opacity-70', 'cursor-not-allowed');
                btnText.innerText = "Apply Changes";
                btnIcon.innerText = "check_circle";
                alert("OTP Verified! Please enter new password.");
            } else {
                alert(data.message || "Invalid OTP");
                btnText.innerText = "Verify OTP";
            }
        } catch (error) {
            console.error('Error:', error);
            alert("An error occurred while verifying OTP");
            btnText.innerText = "Verify OTP";
        } finally {
            actionBtn.disabled = false;
        }
    }
    // Step 3: Reset Password
    else {
        const newPassword = document.getElementById('new-password').value;
        const confirmPassword = document.getElementById('confirm-password').value;

        actionBtn.disabled = true;
        btnText.innerText = "Updating...";
        try {
            const response = await fetch('/reset_password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ new_password: newPassword, confirm_password: confirmPassword })
            });
            const data = await response.json();
            if (data.success) {
                alert("Password reset successfully! Redirecting to login...");
                // Note: The login path is hardcoded here as '/login'. 
                // In the HTML it was "{{ url_for('login') }}".
                // We should ensure this path is correct. Usually '/login' is standard.
                // If not, we could pass it from HTML.
                window.location.href = window.LOGIN_URL;
            } else {
                alert(data.message || "Failed to reset password");
                btnText.innerText = "Apply Changes";
            }
        } catch (error) {
            console.error('Error:', error);
            alert("An error occurred while resetting password");
            btnText.innerText = "Apply Changes";
        } finally {
            actionBtn.disabled = false;
        }
    }
}
