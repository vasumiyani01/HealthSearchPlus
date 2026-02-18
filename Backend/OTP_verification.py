import smtplib
import random
import os
import time
from email.message import EmailMessage
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash
import sys

# Add Database directory to sys.path
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'Database'))
try:
    from db_connection import get_db_connection
except ImportError:
    # Fallback for different directory structures if needed
    from Database.db_connection import get_db_connection

EMAIL = "healthsearchplus@gmail.com"        
APP_PASSWORD = "uwjshplqsoxiivyn"  


def send_otp(receiver_email, name="User"):
    otp = random.randint(100000, 999999)

    msg = EmailMessage()
    msg["From"] = EMAIL
    msg["To"] = receiver_email
    msg["Subject"] = "Verify Your Account"
    msg.set_content(
        f"Dear {name},\n"
        "Welcome to the HealthSearch+ Community.\n\n"
        f"Your One-Time Password (OTP) for account verification is: {otp}\n\n"
        "Please do not share this code with anyone.\n\n"
        "Regards,\n"
        "HealthSearch+ Support Team"
    )

    try:
        server = smtplib.SMTP_SSL("smtp.gmail.com", 465)
        server.login(EMAIL, APP_PASSWORD)
        server.send_message(msg)
        server.quit()
        return otp
    except Exception as e:
        print("❌ Failed to send OTP:", e)
        return None

def handle_signup_otp_send(data, validate_signup_step1):
    """
    Business logic for sending signup OTP.
    Checks validation, existsing user, and sends OTP.
    Returns (success, message, otp, signup_data_for_session)
    """
    email = data.get("email")
    name = data.get("name")
    
    # 1. Validation
    is_valid, msg = validate_signup_step1(data)
    if not is_valid:
        return False, msg, None, None

    # 2. Check existence
    conn = get_db_connection()
    if conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
        if cursor.fetchone():
            conn.close()
            return False, "Email already registered", None, None
        conn.close()
    else:
        return False, "Database connection error", None, None

    # 3. Send OTP
    otp = send_otp(email, name)
    if not otp:
        return False, "Failed to send OTP. Please try again.", None, None
        
    signup_data = {
        "user_type": data.get("user_type"),
        "name": data.get("name"),
        "email": data.get("email"),
        "password": generate_password_hash(data.get("password")),
        "license_number": data.get("license_number").upper() if data.get("license_number") else None
    }
    
    return True, "OTP sent successfully", otp, signup_data

def complete_user_registration(signup_data, files):
    """
    Handles file saving and DB insertion after OTP verification.
    """
    user_type = signup_data.get('user_type')
    doc_path = None

    # 1. Handle Pharmacy Document
    if user_type == 'Pharmacy':
        if 'document' not in files:
            return False, "Verification document is required"
        
        file = files['document']
        if file.filename == '':
            return False, "No file selected"
        
        if not file.content_type.startswith('image/'):
                return False, "Document must be an image"

        filename = f"{int(time.time())}_{secure_filename(file.filename)}"
        upload_folder = os.path.join('Assests', 'document')
        if not os.path.exists(upload_folder):
            os.makedirs(upload_folder)
        
        file.save(os.path.join(upload_folder, filename))
        doc_path = f"Assests/document/{filename}"

    # 2. Save to Database
    conn = get_db_connection()
    if not conn:
        return False, "Database connection error"
            
    try:
        status = "Approved" if user_type == "Citizen" else "Pending"
        cursor = conn.cursor()
        query = "INSERT INTO users (user_type, name, email, password, status, license_number, document) VALUES (%s, %s, %s, %s, %s, %s, %s)"
        values = (
            user_type, 
            signup_data['name'], 
            signup_data['email'], 
            signup_data['password'], 
            status, 
            signup_data['license_number'], 
            doc_path
        )
        cursor.execute(query, values)
        conn.commit()
        return True, "Account created successfully"
    except Exception as e:
        return False, f"Database error: {str(e)}"
    finally:
        conn.close()

def verify_signup_otp(user_otp, stored_otp, signup_data, files):
    """
    Verifies the OTP and if correct, completes registration.
    """
    if not stored_otp or user_otp != stored_otp:
        return False, "Invalid OTP", False
        
    if not signup_data:
        return False, "Session expired. Please try again.", False
        
    success, message = complete_user_registration(signup_data, files)
    return success, message, True

