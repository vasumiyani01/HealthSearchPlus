import smtplib
from email.message import EmailMessage

EMAIL = "healthsearchplus@gmail.com"        
APP_PASSWORD = "uwjshplqsoxiivyn"  


def send_confirmation_email(receiver_email):
    msg = EmailMessage()
    msg["From"] = EMAIL
    msg["To"] = receiver_email
    msg["Subject"] = "Password Changed Successfully"
    msg.set_content(
        f"Dear User,\n"
        "Your HealthSearch+ account password has been changed successfully.\n\n"
        "If you did not make this change, please reset your password immediately.\n"
        "For your security, never share your login details with anyone.\n\n"
        "Regards,\n"
        "HealthSearch+ Support Team"
    )

    try:
        server = smtplib.SMTP_SSL("smtp.gmail.com", 465)
        server.login(EMAIL, APP_PASSWORD)
        server.send_message(msg)
        server.quit()

        return True

    except Exception as e:
        print(f"Failed to send confirmation email: {e}")
        return False



