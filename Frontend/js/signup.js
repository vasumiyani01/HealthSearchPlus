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

function handleUserTypeChange(selectElement) {
    const value = selectElement.value;
    const dynamicFields = document.getElementById('dynamic-fields');
    if (dynamicFields) {
        if (value === 'Pharmacy') {
            dynamicFields.classList.remove('hidden');
        } else {
            dynamicFields.classList.add('hidden');
        }
    }
}

function updateFileName(input) {
    const label = document.getElementById('file-label');
    if (input.files && input.files[0]) {
        label.innerText = input.files[0].name;
        label.classList.add('text-primary');
    } else {
        label.innerText = "Upload Document";
        label.classList.remove('text-primary');
    }
}

function handleLicenseInput(input) {
    // First convert to uppercase and remove invalid chars
    let val = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    // Limit to 12 characters
    if (val.length > 12) val = val.substring(0, 12);
    input.value = val;
}

async function handleSignup() {
    const btnText = document.getElementById('btn-text');
    const btnIcon = document.getElementById('btn-icon');
    const signupBtn = document.getElementById('signup-btn');
    const otpContainer = document.getElementById('otp-container');

    if (otpContainer.classList.contains('hidden')) {
        // Step 1: Send OTP
        const userTypeSelect = document.querySelector('select');
        const userType = userTypeSelect.value;

        const nameInput = document.querySelector('input[placeholder="John Doe"]');
        const emailInput = document.querySelector('input[type="email"]');
        const passwordInput = document.querySelector('input[type="password"]');

        const name = nameInput ? nameInput.value : "";
        const email = emailInput ? emailInput.value : "";
        const password = passwordInput ? passwordInput.value : "";

        const licenseInput = document.getElementById('license-number');
        const licenseNumber = licenseInput ? licenseInput.value : "";

        signupBtn.disabled = true;
        btnText.innerText = "Sending OTP...";

        try {
            const response = await fetch('/signup_send_otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_type: userType,
                    name: name,
                    email: email,
                    password: password,
                    license_number: licenseNumber
                })
            });
            const data = await response.json();

            if (data.success) {
                otpContainer.classList.remove('hidden');
                // Disable inputs except file and otp (file is needed later)
                document.querySelectorAll('input:not(#otp, #verification-document), select').forEach(el => el.disabled = true);
                btnText.innerText = "Verify & Create Account";
                btnIcon.innerText = "verified_user";
                alert("OTP sent to your email!");
            } else {
                alert(data.message || "Failed to send OTP");
                btnText.innerText = "Verify Email";
            }
        } catch (error) {
            console.error('Error:', error);
            alert("An error occurred");
            btnText.innerText = "Verify Email";
        } finally {
            signupBtn.disabled = false;
        }

    } else {
        // Step 2: Verify OTP
        const otpInput = document.getElementById('otp');
        const otp = otpInput ? otpInput.value : "";

        signupBtn.disabled = true;
        btnText.innerText = "Verifying...";

        const formData = new FormData();
        formData.append('otp', otp);

        const userTypeSelect = document.querySelector('select');
        const userType = userTypeSelect ? userTypeSelect.value : "";

        if (userType === 'Pharmacy') {
            const fileInput = document.getElementById('verification-document');
            if (fileInput && fileInput.files[0]) {
                formData.append('document', fileInput.files[0]);
            }
        }

        try {
            const response = await fetch('/signup_verify_otp', {
                method: 'POST',
                body: formData
            });
            const data = await response.json();

            if (data.success) {
                alert("Account Created Successfully! Redirecting...");
                window.location.href = window.DASHBOARD_URL || "/dashboard";
            } else {
                alert(data.message || "Invalid OTP");
                btnText.innerText = "Verify & Create Account";
            }
        } catch (error) {
            console.error('Error:', error);
            alert("Verification failed");
            btnText.innerText = "Verify & Create Account";
        } finally {
            signupBtn.disabled = false;
        }
    }
}
