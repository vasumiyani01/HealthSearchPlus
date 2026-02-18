import re

def validate_email_format(email):
    """
    Validates email is not empty and is a @gmail.com address.
    """
    if not email:
        return False, "Email address is required."
    if not email.lower().endswith("@gmail.com"):
        return False, "Please use a valid Gmail address (@gmail.com)."
    return True, "Valid email"

def validate_pincode_format(pincode):
    """
    Validates that the pincode is exactly 6 digits.
    """
    if not pincode:
        return False, "Pincode is required."
    if not re.match(r'^\d{6}$', str(pincode)):
        return False, "Please enter a valid 6-digit pincode."
    return True, "Valid pincode"

def validate_mobile_format(mobile):
    """
    Validates that the mobile number is exactly 10 digits.
    """
    if not mobile:
        return False, "Mobile number is required."
    if not re.match(r'^\d{10}$', str(mobile)):
        return False, "Please enter a valid 10-digit mobile number."
    return True, "Valid mobile"

def validate_license_format(license_number):
    """
    Validates Pharmacy License format: 6 digits + 2 uppercase chars + 4 digits
    """
    if not license_number:
        return False, "License Number is required for Pharmacy."
    # Rule: 6 digits + 2 chars + 4 digits (e.g., 123456DL1234)
    if not re.match(r'^\d{6}[A-Z]{2}\d{4}$', license_number.upper()):
        return False, "Invalid License format (Expected: 6 digits + 2 letters + 4 digits)"
    return True, "Valid license"

def validate_signup_step1(data):
    """
    Validates the initial signup form data.
    """
    user_type = data.get('user_type')
    name = data.get('name')
    email = data.get('email')
    password = data.get('password')
    license_number = data.get('license_number')
    
    if user_type == "Select User Type" or not user_type:
        return False, "Please select a User Type"
    
    if not all([name, email, password]):
        return False, "Please fill in all required fields"
    
    email_valid, email_msg = validate_email_format(email)
    if not email_valid:
        return False, email_msg
    
    if user_type == 'Pharmacy':
        lic_valid, lic_msg = validate_license_format(license_number)
        if not lic_valid:
            return False, lic_msg
            
    return True, "Validation successful"

def validate_login_input(data):
    """
    Validates login input (Email domain).
    """
    return validate_email_format(data.get('email'))

def validate_forgot_password_email(data):
    """
    Validates email for forgot password.
    """
    return validate_email_format(data.get('email', ''))

def validate_otp_input(data):
    """
    Validates OTP input format.
    """
    otp = data.get("otp")
    if not otp:
        return False, "OTP is required"
    
    if len(str(otp)) != 6 or not str(otp).isdigit():
        return False, "Please enter a valid 6-digit OTP"
        
    return True, "Validation successful"

def validate_reset_password(data):
    """
    Validates password reset fields.
    """
    new_password = data.get("new_password")
    confirm_password = data.get("confirm_password")
    
    if not new_password or not confirm_password:
        return False, "Please enter and confirm your new password"
    
    if new_password != confirm_password:
        return False, "Passwords do not match"
        
    return True, "Validation successful"

def validate_profile_update(data):
    """
    Validates profile update data (name, mobile, pincode, etc).
    """
    if not data.get('name'):
        return False, "Name is required"
    
    if data.get('mobile'):
        mob_valid, mob_msg = validate_mobile_format(data.get('mobile'))
        if not mob_valid: return False, mob_msg
        
    if data.get('pincode'):
        pin_valid, pin_msg = validate_pincode_format(data.get('pincode'))
        if not pin_valid: return False, pin_msg
        
    return True, "Validation successful"

def validate_admin_user_input(data, files=None):
    """
    Validates the admin 'Add User' form.
    """
    name = data.get("name")
    email = data.get("email")
    password = data.get("password")
    user_type = data.get("user_type")
    license_number = data.get("license_number")

    if not all([name, email, password, user_type]):
        return False, "Missing required fields (Name, Email, Password, Type)"
    
    email_valid, email_msg = validate_email_format(email)
    if not email_valid: return False, email_msg

    if user_type == 'Pharmacy':
        lic_valid, lic_msg = validate_license_format(license_number)
        if not lic_valid: return False, lic_msg
        
        if files and 'document' in files:
            file = files['document']
            if file and file.filename != '':
                if not file.content_type.startswith('image/'):
                    return False, "Verification document must be an image"
            else:
                return False, "Verification document is required for Pharmacy"
        elif not files:
             # If files not provided but type is pharmacy, we might just be checking text fields
             pass 

    return True, "Validation successful"

def validate_medicine_input(data):
    """
    Validates admin medicine entry.
    """
    if not all([data.get("name"), data.get("manufacturer"), data.get("purpose")]):
        return False, "Medicine Name, Manufacturer, and Purpose are required"
    return True, "Validation successful"

def validate_offline_bill_input(data, is_update=False):
    """
    Validates the offline billing data from pharmacy.
    """
    required = ["customerName", "contact", "address", "totalAmount", "paymentMode", "items"]
    if is_update:
        required.append("invoiceNo")

    for field in required:
        if not data.get(field):
            return False, f"Missing field: {field}"
    
    # Contact validation
    mob_valid, mob_msg = validate_mobile_format(data.get("contact"))
    if not mob_valid: return False, mob_msg
    
    # Items validation
    items = data.get("items", [])
    if not items or len(items) == 0:
        return False, "At least one medicine item is required"
        
    return True, "Validation successful"
