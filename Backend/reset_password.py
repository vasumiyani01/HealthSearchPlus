import smtplib
import random
import os
import sys
from email.message import EmailMessage
from werkzeug.security import generate_password_hash

# Add Database directory to sys.path
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'Database'))
try:
    from db_connection import get_db_connection
except ImportError:
    from Database.db_connection import get_db_connection

from reset_done import send_confirmation_email

EMAIL = "healthsearchplus@gmail.com"        
APP_PASSWORD = "uwjshplqsoxiivyn"

def send_reset_otp(receiver_email):
    """
    Sends a 6-digit OTP for password reset.
    """
    otp = random.randint(100000, 999999)

    msg = EmailMessage()
    msg["From"] = EMAIL
    msg["To"] = receiver_email
    msg["Subject"] = "Reset Password"
    msg.set_content(
        f"Dear User,\n"
        "We received a request to reset your HealthSearch+ account password.\n\n"
        f"Your One-Time Password (OTP) for password reset is: {otp}\n\n"
        "Please do not share this code with anyone.\n"
        "If you did not request this, please ignore this email.\n\n"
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
        print("❌ Failed to send reset OTP:", e)
        return None

def handle_forgot_password_step1(data, validate_forgot_password_email):
    """
    Validates email, checks user existence, and sends OTP.
    """
    email = data.get("email")
    
    # 1. Validation
    is_valid, msg = validate_forgot_password_email(data)
    if not is_valid:
        return False, msg, None

    # 2. Check existence
    conn = get_db_connection()
    if conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
        exists = cursor.fetchone()
        conn.close()
        if not exists:
            return False, "No account found with this email", None
    else:
        return False, "Database connection error", None

    # 3. Send OTP
    otp = send_reset_otp(email)
    if not otp:
        return False, "Failed to send OTP. Please try again.", None
        
    return True, "OTP sent successfully", otp

def verify_reset_otp(user_otp, stored_otp):
    """
    Simple verification of the reset OTP.
    """
    if not stored_otp or user_otp != stored_otp:
        return False, "Invalid OTP"
    return True, "OTP verified successfully"

def perform_password_reset(new_password, email, validate_reset_password):
    """
    Validates the new password and updates the database.
    """
    # 1. Validation (matches, etc.)
    # We pass data as a dict if validate_reset_password expects it
    is_valid, msg = validate_reset_password({"new_password": new_password, "confirm_password": new_password})
    if not is_valid:
        return False, msg

    hashed_password = generate_password_hash(new_password)
    
    conn = get_db_connection()
    if not conn:
        return False, "Database connection error"
        
    try:
        cursor = conn.cursor()
        cursor.execute("UPDATE users SET password = %s WHERE email = %s", (hashed_password, email))
        conn.commit()
        
        # Send confirmation email
        send_confirmation_email(email)
        return True, "Password reset successfully"
    except Exception as e:
        return False, f"Database error: {str(e)}"
    finally:
        conn.close()
