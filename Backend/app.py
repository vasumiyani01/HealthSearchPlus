from flask import Flask, render_template, request, jsonify, session, url_for, redirect, send_from_directory

from validation import (
    validate_signup_step1, validate_otp_input, validate_login_input,
    validate_forgot_password_email, validate_reset_password,
    validate_profile_update, validate_admin_user_input,
    validate_medicine_input, validate_offline_bill_input,
    validate_pincode_format
)
from reset_done import send_confirmation_email
from OTP_verification import handle_signup_otp_send, verify_signup_otp
from reset_password import handle_forgot_password_step1, verify_reset_otp, perform_password_reset
import sys
import os
from werkzeug.security import generate_password_hash, check_password_hash

# Add Database directory to sys.path
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'Database'))
from db_connection import get_db_connection

app = Flask(
    __name__,
    template_folder="../frontend/html",
    static_folder="../frontend"
)
app.secret_key = "secret_key_for_session_management"

#Home Page
@app.route("/")
def home():
    conn = get_db_connection()
    medicines = []
    pharmacies = []
    if conn:
        try:
            cursor = conn.cursor(dictionary=True)
            # Fetch Medicines
            cursor.execute("SELECT name, image FROM medicines")
            medicines = cursor.fetchall()
            
            # Fetch Pharmacies (default pincode 380059)
            cursor.execute("SELECT name, address, city, state, pincode FROM users WHERE user_type = 'Pharmacy' AND status = 'Approved' AND pincode = '380059'")
            pharmacies = cursor.fetchall()
        except Exception as e:
            print(f"Error fetching home data: {e}")
        finally:
            conn.close()
    return render_template("index.html", medicines=medicines, pharmacies=pharmacies)

#Login Page
@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "GET" and "email" in session:
        return redirect(url_for("dashboard"))

    if request.method == "POST":
        data = request.json
        email = data.get("email")
        password = data.get("password")
        
        # Validation
        is_valid, msg = validate_login_input(data)
        if not is_valid:
            return jsonify({"success": False, "message": msg}), 400
            
        conn = get_db_connection()
        if not conn:
            return jsonify({"success": False, "message": "Database connection error"}), 500
            
        try:
            cursor = conn.cursor(dictionary=True)
            cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
            user = cursor.fetchone()
            
            if user and check_password_hash(user['password'], password):
                if user.get('status') == 'Pending':
                    return jsonify({"success": False, "message": "Your account is pending approval."}), 403
                    
                session["email"] = user['email']
                session["name"] = user['name']
                session["user_type"] = user['user_type']
                return jsonify({"success": True, "message": "Login successful"})
            else:
                return jsonify({"success": False, "message": "Invalid email or password"}), 401
        except Exception as e:
            return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500
        finally:
            conn.close()
            
    return render_template("login.html")


#Signup Page
@app.route("/signup")
def signup():
    return render_template("signup.html")

#Forgot Password Page
@app.route("/forgot_password")
def forgot_password():
    return render_template("forgot_password.html")

# Send OTP Route (Forgot Password)
@app.route("/send_otp", methods=["POST"])
def send_otp_route():
    data = request.json
    success, message, otp = handle_forgot_password_step1(data, validate_forgot_password_email)
    
    if success:
        session["otp"] = str(otp)
        session["reset_email"] = data.get("email")
        return jsonify({"success": True, "message": message})
    else:
        status_code = 404 if "No account found" in message else 400
        if "Database connection error" in message: status_code = 500
        return jsonify({"success": False, "message": message}), status_code

# Verify OTP Route (Forgot Password)
@app.route("/verify_otp", methods=["POST"])
def verify_otp_route():
    data = request.json
    user_otp = data.get("otp")
    
    # Validation of input format
    is_valid, msg = validate_otp_input(data)
    if not is_valid:
        return jsonify({"success": False, "message": msg}), 400
    
    success, message = verify_reset_otp(user_otp, session.get("otp"))
    if success:
        session["verified"] = True
        return jsonify({"success": True, "message": message})
    else:
        return jsonify({"success": False, "message": message}), 400

# Signup Send OTP Route
@app.route("/signup_send_otp", methods=["POST"])
def signup_send_otp_route():
    data = request.json
    success, message, otp, signup_data = handle_signup_otp_send(data, validate_signup_step1)
    
    if not success:
        return jsonify({"success": False, "message": message}), 400
    
    session["signup_data"] = signup_data
    session["signup_otp"] = str(otp) 
    return jsonify({"success": True, "message": message})

# Signup Verify OTP Route
@app.route("/signup_verify_otp", methods=["POST"])
def signup_verify_otp_route():
    # Handle both JSON and FormData
    if request.is_json:
        data = request.json
        user_otp = data.get("otp")
    else:
        user_otp = request.form.get("otp")
    
    # Validation
    is_valid, msg = validate_otp_input({"otp": user_otp, "signup_verify_otp": True})
    if not is_valid:
        return jsonify({"success": False, "message": msg}), 400
    
    # Business logic for comparison and registration
    success, message, otp_valid = verify_signup_otp(
        user_otp, 
        session.get("signup_otp"), 
        session.get("signup_data"), 
        request.files
    )
    
    if success:
        signup_data = session.get("signup_data")
        # Auto-login after verification
        session["email"] = signup_data['email']
        session["name"] = signup_data['name']
        session["user_type"] = signup_data['user_type']
        
        # Clear sensitive session data
        session.pop("signup_otp", None)
        session.pop("signup_data", None)
        
        return jsonify({"success": True, "message": message})
    else:
        status_code = 400 if not otp_valid else 500
        return jsonify({"success": False, "message": message}), status_code

# Reset Password Route
@app.route("/reset_password", methods=["POST"])
def reset_password_route():
    if not session.get("verified"):
        return jsonify({"success": False, "message": "Unauthorized"}), 401
    
    data = request.json
    new_password = data.get("new_password")
    reset_email = session.get("reset_email")
    
    if not new_password or not reset_email:
         return jsonify({"success": False, "message": "Missing reset information"}), 400

    success, message = perform_password_reset(new_password, reset_email, validate_reset_password)
    
    if success:
        # Clear session sensitive data
        session.pop("otp", None)
        session.pop("verified", None)
        session.pop("reset_email", None)
        return jsonify({"success": True, "message": message})
    else:
        return jsonify({"success": False, "message": message}), 400


# Dashboard Page
@app.route("/dashboard")
def dashboard():
    if "email" not in session:
        return redirect(url_for("login"))
    
    user_type = session.get("user_type")
    
    if user_type and user_type.lower() == "admin":
        conn = get_db_connection()
        stats = {"total_users": 0, "pending_approvals": 0, "total_medicines": 0, "total_online_orders": 0}
        recent_pending = []
        all_users = []
        all_medicines = []
        if conn:
            try:
                cursor = conn.cursor(dictionary=True)
                # Total Users (excluding Admin)
                cursor.execute("SELECT COUNT(*) as count FROM users WHERE LOWER(user_type) != 'admin'")
                stats['total_users'] = cursor.fetchone()['count']
                
                # Pending Approvals
                cursor.execute("SELECT COUNT(*) as count FROM users WHERE LOWER(`status`) = 'pending'")
                stats['pending_approvals'] = cursor.fetchone()['count']
                
                # Total Medicines
                cursor.execute("SELECT COUNT(*) as count FROM medicines")
                stats['total_medicines'] = cursor.fetchone()['count']

                # Total Online Orders
                cursor.execute("SELECT COUNT(*) as count FROM orders WHERE LOWER(order_type) = 'online'")
                stats['total_online_orders'] = cursor.fetchone()['count']

                # Recent Pending Approvals - Using a Queue to process FIFO
                cursor.execute("SELECT name, user_type, created_at FROM users WHERE LOWER(`status`) = 'pending' ORDER BY created_at DESC LIMIT 5")
                pending_results = cursor.fetchall()
                
                from sort_filter import Queue
                q = Queue()
                for p in pending_results:
                    q.enqueue(p)
                
                recent_pending = []
                while not q.is_empty():
                    item = q.dequeue()
                    if item.get('created_at'):
                        item['created_at'] = str(item['created_at'])
                    recent_pending.append(item)


                # Fetch all users (excluding Admin) for the Manage Users view
                cursor.execute("SELECT id, name, email, user_type, `status`, license_number, document, mobile, address, state, city, pincode, created_at, updated_at FROM users WHERE LOWER(user_type) != 'admin' ORDER BY name ASC")
                all_users = cursor.fetchall()
                for user in all_users:
                    if user.get('created_at'):
                        user['created_at'] = str(user['created_at'])
                    if user.get('updated_at'):
                        user['updated_at'] = str(user['updated_at'])

                # Fetch all medicines for the Medicines view
                cursor.execute("SELECT id, name, manufacturer, pros, cons, purpose, image, prescription_required, category FROM medicines ORDER BY name ASC")
                all_medicines = cursor.fetchall()

            except Exception as e:
                print(f"Error fetching admin stats: {e}")
            finally:
                conn.close()
        return render_template("dashboard_admin.html", stats=stats, recent_pending=recent_pending, all_users=all_users, all_medicines=all_medicines)
    elif user_type == "Citizen":
        conn = get_db_connection()
        user_data = None
        profile_incomplete = False
        
        if conn:
            try:
                cursor = conn.cursor(dictionary=True)
                cursor.execute("SELECT * FROM users WHERE email = %s", (session.get("email"),))
                user_data = cursor.fetchone()
                
                if user_data:
                    # Check for missing critical fields
                    required_fields = ['mobile', 'address', 'state', 'city', 'pincode']
                    profile_incomplete = any(not user_data.get(field) for field in required_fields)
            except Exception as e:
                print(f"Error fetching user data: {e}")
            finally:
                conn.close()
                
        return render_template("dashboard_citizen.html", user=user_data, profile_incomplete=profile_incomplete)
    elif user_type == "Pharmacy":
        conn = get_db_connection()
        user_data = None
        profile_incomplete = False
        
        medicines_list = []
        recent_bills = []
        last_id = 0
        next_invoice_id = 1
        total_online_orders = 0
        online_orders = []
        
        if conn:
            try:
                cursor = conn.cursor(dictionary=True)
                cursor.execute("SELECT * FROM users WHERE email = %s", (session.get("email"),))
                user_data = cursor.fetchone()
                
                if user_data:
                    required_fields = ['mobile', 'address', 'state', 'city', 'pincode']
                    profile_incomplete = any(not user_data.get(field) for field in required_fields)
                
                    cursor.execute("SHOW TABLES LIKE 'pharmacy_medicines'")
                    if cursor.fetchone():
                        cursor.execute("SHOW COLUMNS FROM pharmacy_medicines LIKE 'pharmacy_id'")
                        if not cursor.fetchone():
                            cursor.execute("DROP TABLE pharmacy_medicines")
                            conn.commit()

                    cursor.execute("""
                        CREATE TABLE IF NOT EXISTS pharmacy_medicines (
                            id INT AUTO_INCREMENT PRIMARY KEY,
                            pharmacy_id INT NOT NULL,
                            medicine_id INT NOT NULL,
                            price DECIMAL(10, 2),
                            stock INT DEFAULT 0,
                            mfg_date VARCHAR(20),
                            exp_date VARCHAR(20),
                            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                            UNIQUE KEY unique_pharmacy_medicine (pharmacy_id, medicine_id),
                            FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE CASCADE,
                            FOREIGN KEY (pharmacy_id) REFERENCES users(id) ON DELETE CASCADE
                        )
                    """)
                    conn.commit()
                    
                    conn.commit()

                    query = """
                        SELECT m.*, 
                               pm.price as pharmacy_price, 
                               pm.stock as pharmacy_stock, 
                               pm.mfg_date as pharmacy_mfg, 
                               pm.exp_date as pharmacy_exp 
                        FROM medicines m 
                        LEFT JOIN pharmacy_medicines pm 
                        ON m.id = pm.medicine_id AND pm.pharmacy_id = %s 
                    """
                    cursor.execute(query, (user_data['id'],))
                    medicines_list = cursor.fetchall()
                    
                    # Refactored: Use Python-based DSA (QuickSort/LinkedList) instead of SQL sorting
                    from sort_filter import process_inventory
                    medicines_list = process_inventory(medicines_list, sort_by='az')


                def format_date_display(date_val):
                    if not date_val or date_val == 'N/A' or date_val == 'None' or date_val == '0000-00-00':
                        return 'N/A'
                    from datetime import date, datetime
                    if isinstance(date_val, (date, datetime)):
                        return date_val.strftime('%d-%m-%Y')
                    if isinstance(date_val, str) and '-' in date_val:
                        try:
                            parts = date_val.strip().split('-')
                            if len(parts) == 3:
                                if len(parts[0]) == 4:
                                    return f"{parts[2]}-{parts[1]}-{parts[0]}"
                                return f"{parts[0]}-{parts[1]}-{parts[2]}"
                        except: pass
                    if isinstance(date_val, str):
                        return date_val.replace('/', '-')
                    return str(date_val)

                for med in medicines_list:
                    med['price'] = med['pharmacy_price'] if med['pharmacy_price'] is not None else 0
                    med['stock'] = med['pharmacy_stock'] if med['pharmacy_stock'] is not None else 0
                    med['mfg_date'] = format_date_display(med['pharmacy_mfg'])
                    med['exp_date'] = format_date_display(med['pharmacy_exp'])

                # Fetch next invoice ID from orders table
                cursor.execute("SELECT MAX(invoice_no) as last_id FROM orders")
                last_order = cursor.fetchone()
                last_id = last_order['last_id'] if last_order and last_order['last_id'] is not None else 0
                next_invoice_id = last_id + 1

                # Fetch recent offline orders for this pharmacy
                cursor.execute("""
                    SELECT invoice_no as order_id, invoice_no as invoiceNo, customer_name as customerName, 
                           customer_mobile as contact, customer_address as address, total_amount as totalAmount, 
                           bill_date as date, payment_mode as paymentMode
                    FROM orders 
                    WHERE pharmacy_id = %s AND order_type = 'Offline'
                    ORDER BY invoice_no DESC
                """, (user_data['id'],))
                recent_bills = cursor.fetchall()
                
                if recent_bills:
                    # Fetch items for offline orders
                    order_ids = [str(b['invoiceNo']) for b in recent_bills]
                    order_ids_str = ",".join(order_ids)
                    
                    cursor.execute(f"""
                        SELECT oi.invoice_no, oi.medicine_id, oi.quantity as qty, oi.price as rate, 
                               (oi.quantity * oi.price) as amount, m.name as `desc`,
                               pm.exp_date as expiry
                        FROM order_items oi
                        JOIN medicines m ON oi.medicine_id = m.id
                        LEFT JOIN pharmacy_medicines pm ON m.id = pm.medicine_id AND pm.pharmacy_id = {user_data['id']}
                        WHERE oi.invoice_no IN ({order_ids_str})
                    """)
                    all_items = cursor.fetchall()
                    
                    # Group items by invoice_no
                    items_by_invoice = {}
                    for item in all_items:
                        inv = item['invoice_no']
                        if 'expiry' in item:
                            item['expiry'] = format_date_display(item['expiry'])
                        if inv not in items_by_invoice:
                            items_by_invoice[inv] = []
                        items_by_invoice[inv].append(item)
                    
                    # Attach items to bills
                    for bill in recent_bills:
                        bill['items'] = items_by_invoice.get(bill['invoiceNo'], [])
                        if bill['date']:
                            bill['date'] = bill['date'].strftime('%d-%m-%Y')
                        else:
                            bill['date'] = 'N/A'
                else:
                    recent_bills = []

                # Fetch Online Orders (Independent of offline bills)
                cursor.execute("""
                    SELECT *
                    FROM orders
                    WHERE pharmacy_id = %s AND order_type IN ('Online', 'online')
                    ORDER BY bill_date DESC
                """, (user_data['id'],))
                online_orders = cursor.fetchall()
                total_online_orders = len(online_orders)

                if online_orders:
                    online_invoice_nos = [str(o['invoice_no']) for o in online_orders]
                    if online_invoice_nos:
                        ids_str = ",".join(online_invoice_nos)
                        cursor.execute(f"""
                            SELECT oi.*, m.name as medicine_name
                            FROM order_items oi
                            JOIN medicines m ON oi.medicine_id = m.id
                            WHERE oi.invoice_no IN ({ids_str})
                        """)
                        online_items = cursor.fetchall()
                        
                        # Group items
                        online_items_map = {}
                        for item in online_items:
                            inv = item['invoice_no']
                            if inv not in online_items_map: online_items_map[inv] = []
                            online_items_map[inv].append(item)
                        
                        # Attach items
                        for order in online_orders:
                            order['medicine_list'] = online_items_map.get(order['invoice_no'], [])
                            # Date formatting moved to template
                else:
                    online_orders = []
                
            except Exception as e:
                print(f"Error fetching pharmacy data: {e}")
            finally:
                conn.close()
                
        return render_template("dashboard_pharmacy.html", 
                             user=user_data, 
                             profile_incomplete=profile_incomplete, 
                             medicines=medicines_list,
                             last_id=last_id,
                             next_invoice_id=next_invoice_id,
                             recent_bills=recent_bills,
                             total_orders=total_online_orders,
                             online_orders=online_orders)

    else:
        return redirect(url_for("login"))

@app.route("/delete_user/<int:user_id>", methods=["DELETE"])
def delete_user(user_id):
    if session.get("user_type").lower() != "admin":
        return jsonify({"success": False, "message": "Unauthorized"}), 403
    
    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500
        
    try:
        cursor = conn.cursor()
        # Ensure we don't delete an admin by mistake (additional safety)
        cursor.execute("DELETE FROM users WHERE id = %s AND user_type != 'Admin'", (user_id,))
        conn.commit()
        return jsonify({"success": True, "message": "User deleted successfully"})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        conn.close()

@app.route("/admin/add_user", methods=["POST"])
def admin_add_user():
    if session.get("user_type").lower() != "admin":
        return jsonify({"success": False, "message": "Unauthorized"}), 403
    
    # Use request.form for multipart/form-data
    name = request.form.get("name")
    email = request.form.get("email")
    password = request.form.get("password")
    user_type = request.form.get("user_type")
    license_number = request.form.get("license_number")

    # Validation
    is_valid, msg = validate_admin_user_input(request.form, request.files)
    if not is_valid:
        return jsonify({"success": False, "message": msg}), 400

    doc_path = None
    if user_type == 'Pharmacy':
        if 'document' in request.files:
            file = request.files['document']
            if file and file.filename != '':
                
                from werkzeug.utils import secure_filename
                import time
                filename = f"{int(time.time())}_{secure_filename(file.filename)}"
                upload_folder = os.path.join('Assests', 'document')
                if not os.path.exists(upload_folder):
                    os.makedirs(upload_folder)
                
                file.save(os.path.join(upload_folder, filename))
                doc_path = f"Assests/document/{filename}"

    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500
        
    try:
        cursor = conn.cursor()
        # Check if email exists
        cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
        if cursor.fetchone():
            return jsonify({"success": False, "message": "Email already exists"}), 400
            
        hashed_password = generate_password_hash(password)
        # Admins create Citizens as Approved, Pharmacies as Pending
        status = "Approved" if user_type == "Citizen" else "Pending"
        
        cursor.execute("INSERT INTO users (name, email, password, user_type, status, license_number, document) VALUES (%s, %s, %s, %s, %s, %s, %s)",
                       (name, email, hashed_password, user_type, status, license_number, doc_path))
        conn.commit()
        return jsonify({"success": True, "message": "User created successfully"})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        conn.close()

@app.route("/admin/approve_user/<int:user_id>", methods=["POST"])
def admin_approve_user(user_id):
    if session.get("user_type").lower() != "admin":
        return jsonify({"success": False, "message": "Unauthorized"}), 403
    
    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500
        
    try:
        cursor = conn.cursor()
        cursor.execute("UPDATE users SET status = 'Approved', updated_at = CURRENT_TIMESTAMP WHERE id = %s", (user_id,))
        conn.commit()
        return jsonify({"success": True, "message": "User approved successfully"})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        conn.close()

@app.route("/update_profile", methods=["POST"])
def update_profile():
    if "email" not in session:
        return jsonify({"success": False, "message": "Unauthorized"}), 401
    
    data = request.json
    # Validation
    is_valid, msg = validate_profile_update(data)
    if not is_valid:
        return jsonify({"success": False, "message": msg}), 400
    
    try:
        conn = get_db_connection()
        if not conn:
            return jsonify({"success": False, "message": "Database error"}), 500
            
        cursor = conn.cursor()
        
        # Check if updating existing user columns or strict validation?
        # Assuming columns exist as requested feature implies
        query = """
            UPDATE users 
            SET name = %s, mobile = %s, address = %s, state = %s, city = %s, pincode = %s
            WHERE email = %s
        """
        values = (
            data.get('name'),
            data.get('mobile'),
            data.get('address'),
            data.get('state'),
            data.get('city'),
            data.get('pincode'),
            session['email']
        )
        
        cursor.execute(query, values)
        conn.commit()
        
        # Update session name just in case
        if data.get('name'):
            session['name'] = data.get('name')
            
        return jsonify({"success": True, "message": "Profile updated successfully"})
        
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        if conn:
            conn.close()

# Logout Route
@app.route('/Assests/<path:filename>')
def serve_assets(filename):
    return send_from_directory(os.path.join(os.path.dirname(__file__), '..', 'Assests'), filename)

@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))

@app.route("/update_medicine_stock", methods=["POST"])
def update_medicine_stock():
    if "email" not in session or session.get("user_type") != "Pharmacy":
        return jsonify({"success": False, "message": "Unauthorized"}), 401
    
    data = request.json
    medicine_id = data.get("medicine_id")
    price = data.get("price")
    stock = data.get("stock")
    mfg = data.get("mfg_date")
    exp = data.get("exp_date")

    # Helper to convert dates to YYYY-MM-DD format (Required for SQL DATE columns)
    def standardize_date(date_str):
        if not date_str:
            return None
            
        # Handle MM/YYYY to YYYY-MM-01
        if len(date_str) == 7 and date_str[2] == '/':
             try:
                 month, year = date_str.split('/')
                 if 1 <= int(month) <= 12:
                     return f"{year}-{month}-01"
             except ValueError:
                 pass
             return None
             
        # Handle DD-MM-YYYY to YYYY-MM-DD
        if len(date_str) == 10 and date_str[2] == '-' and date_str[5] == '-':
            try:
                day, month, year = date_str.split('-')
                if 1 <= int(month) <= 12 and 1 <= int(day) <= 31:
                    return f"{year}-{month}-{day}"
            except ValueError:
                pass
            
        # Handle YYYY-MM-DD (already correct)
        if len(date_str) == 10 and date_str[4] == '-':
            return date_str
            
        return None 

    mfg = standardize_date(mfg)
    exp = standardize_date(exp)

    if not medicine_id:
        return jsonify({"success": False, "message": "Invalid medicine ID"}), 400

    conn = get_db_connection()
    if conn:
        try:
            cursor = conn.cursor()
            # Get Pharmacy ID
            cursor.execute("SELECT id FROM users WHERE email = %s", (session["email"],))
            user_row = cursor.fetchone()
            if not user_row:
                return jsonify({"success": False, "message": "User not found"}), 404
            pharmacy_id = user_row[0]

            query = """
                INSERT INTO pharmacy_medicines (pharmacy_id, medicine_id, price, stock, mfg_date, exp_date)
                VALUES (%s, %s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE 
                price = VALUES(price), 
                stock = VALUES(stock), 
                mfg_date = VALUES(mfg_date), 
                exp_date = VALUES(exp_date)
            """
            cursor.execute(query, (pharmacy_id, medicine_id, price, stock, mfg, exp))
            conn.commit()
            return jsonify({"success": True, "message": "Record updated successfully"})
        except Exception as e:
            print(f"Error updating stock: {e}")
            return jsonify({"success": False, "message": "Database error"}), 500
        finally:
            conn.close()
    return jsonify({"success": False, "message": "Database connection failed"}), 500

@app.route("/clear_medicine_details", methods=["POST"])
def clear_medicine_details():
    if "email" not in session or session.get("user_type") != "Pharmacy":
        return jsonify({"success": False, "message": "Unauthorized"}), 401
    
    data = request.json
    medicine_id = data.get("medicine_id")

    if not medicine_id:
        return jsonify({"success": False, "message": "Invalid medicine ID"}), 400

    conn = get_db_connection()
    if conn:
        try:
            cursor = conn.cursor()
            # Get Pharmacy ID
            cursor.execute("SELECT id FROM users WHERE email = %s", (session["email"],))
            user_row = cursor.fetchone()
            if not user_row:
                return jsonify({"success": False, "message": "User not found"}), 404
            pharmacy_id = user_row[0]

            query = "DELETE FROM pharmacy_medicines WHERE pharmacy_id = %s AND medicine_id = %s"
            cursor.execute(query, (pharmacy_id, medicine_id))
            conn.commit()
            return jsonify({"success": True, "message": "Record cleared successfully"})
        except Exception as e:
            print(f"Error clearing stock: {e}")
            return jsonify({"success": False, "message": "Database error"}), 500
        finally:
            conn.close()
    return jsonify({"success": False, "message": "Database connection failed"}), 500

@app.route("/search_medicines")
def search_medicines():
    if "email" not in session:
        return jsonify({"success": False, "message": "Unauthorized"}), 401
        
    query = request.args.get('q', '')
    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500

    try:
        cursor = conn.cursor(dictionary=True)
        if not query:
             # Return random/top medicines if query is empty
             cursor.execute("SELECT * FROM medicines ORDER BY name ASC LIMIT 50")
        else:
            # Search by name, purpose, manufacturer
            sql = """
                SELECT * FROM medicines 
                WHERE name LIKE %s OR purpose LIKE %s OR manufacturer LIKE %s 
                LIMIT 50
            """
            search_term = f"%{query}%"
            cursor.execute(sql, (search_term, search_term, search_term))
            
        results = cursor.fetchall()
        
        # Handle enum and date types if necessary:
        for med in results:
            if 'created_at' in med:
                med['created_at'] = str(med['created_at'])
            if 'updated_at' in med:
                med['updated_at'] = str(med['updated_at'])
                
        return jsonify(results)
    except Exception as e:
        print(f"Search error: {e}")
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        if conn:
            conn.close()

@app.route("/search_pharmacies")
def search_pharmacies():
    if "email" not in session:
        return jsonify({"success": False, "message": "Unauthorized"}), 401
        
    query = request.args.get('q', '')
    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500

    try:
        cursor = conn.cursor(dictionary=True)
        if not query:
             # Return random/top pharmacies if query is empty
            cursor.execute("SELECT name, email, mobile, address, city, state, pincode FROM users WHERE user_type = 'Pharmacy' AND status = 'Approved' ORDER BY name ASC LIMIT 50")
        else:
            # Search by name, city, pincode
            sql = """
                SELECT name, email, mobile, address, city, state, pincode 
                FROM users 
                WHERE user_type = 'Pharmacy' AND status = 'Approved' 
                AND (name LIKE %s OR city LIKE %s OR pincode LIKE %s)
                LIMIT 50
            """
            search_term = f"%{query}%"
            cursor.execute(sql, (search_term, search_term, search_term))
            
        results = cursor.fetchall()
        
        return jsonify(results)
    except Exception as e:
        print(f"Search error: {e}")
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        if conn:
            conn.close()

@app.route("/get_pharmacies_by_pincode")
def get_pharmacies_by_pincode():
    pincode = request.args.get('pincode')
    if not pincode:
        return jsonify([])

    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500

    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT name, city, pincode FROM users WHERE user_type = 'Pharmacy' AND status = 'Approved' AND pincode = %s", (pincode,))
        pharmacies = cursor.fetchall()
        return jsonify(pharmacies)
    except Exception as e:
        print(f"Error fetching pharmacies: {e}")
        return jsonify([])
    finally:
        if conn:
            conn.close()

@app.route("/admin/add_medicine", methods=["POST"])
def admin_add_medicine():
    if session.get("user_type") != "Admin":
        return jsonify({"success": False, "message": "Unauthorized"}), 403
    
    name = request.form.get("name")
    manufacturer = request.form.get("manufacturer")
    purpose = request.form.get("purpose")
    pros = request.form.get("pros")
    cons = request.form.get("cons")
    prescription_required = request.form.get("prescription_required", "No")
    category = request.form.get("category", "Tablet")
    
    # Validation
    is_valid, msg = validate_medicine_input(request.form)
    if not is_valid:
        return jsonify({"success": False, "message": msg}), 400

    img_path = None
    if 'image' in request.files:
        file = request.files['image']
        if file and file.filename != '':
            from werkzeug.utils import secure_filename
            import time
            filename = f"med_{int(time.time())}_{secure_filename(file.filename)}"
            upload_folder = os.path.join('frontend', 'static', 'img', 'medicines')
            if not os.path.exists(upload_folder):
                os.makedirs(upload_folder)
            file.save(os.path.join(upload_folder, filename))
            img_path = f"/static/img/medicines/{filename}"

    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500
    
    try:
        cursor = conn.cursor()
        query = "INSERT INTO medicines (name, manufacturer, purpose, pros, cons, image, prescription_required, category) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)"
        cursor.execute(query, (name, manufacturer, purpose, pros, cons, img_path, prescription_required, category))
        conn.commit()
        return jsonify({"success": True, "message": "Medicine added successfully"})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        conn.close()

@app.route("/admin/delete_medicine/<int:med_id>", methods=["DELETE"])
def admin_delete_medicine(med_id):
    if session.get("user_type") != "Admin":
        return jsonify({"success": False, "message": "Unauthorized"}), 403
    
    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500
    
    try:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM medicines WHERE id = %s", (med_id,))
        conn.commit()
        return jsonify({"success": True, "message": "Medicine deleted from repository"})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        conn.close()

@app.route("/generate_offline_bill", methods=["POST"])
def generate_offline_bill():
    if "email" not in session or session.get("user_type") != "Pharmacy":
        return jsonify({"success": False, "message": "Unauthorized"}), 401
    
    data = request.json
    customer_name = data.get("customerName")
    customer_mobile = data.get("contact")
    customer_address = data.get("address")
    total_amount = data.get("totalAmount")
    payment_mode = data.get("paymentMode")
    items = data.get("items")
    
    # Validation
    is_valid, msg = validate_offline_bill_input(data)
    if not is_valid:
        return jsonify({"success": False, "message": msg}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500
        
    try:
        cursor = conn.cursor(dictionary=True)
        # Get Pharmacy ID
        cursor.execute("SELECT id FROM users WHERE email = %s", (session["email"],))
        pharmacy = cursor.fetchone()
        if not pharmacy:
            return jsonify({"success": False, "message": "Pharmacy not found"}), 404
        pharmacy_id = pharmacy['id']

        # Insert Order
        query = """
            INSERT INTO orders (pharmacy_id, customer_name, customer_mobile, customer_address, order_type, status, total_amount, payment_mode, bill_date)
            VALUES (%s, %s, %s, %s, 'Offline', 'Paid', %s, %s, NOW())
        """
        cursor.execute(query, (pharmacy_id, customer_name, customer_mobile, customer_address, total_amount, payment_mode))
        order_id = cursor.lastrowid

        # Insert Items and Decrease Stock
        for item in items:
            med_id = item.get('med_id')
            qty = int(item.get('qty'))
            price = float(item.get('rate'))
            
            if med_id:
                cursor.execute("INSERT INTO order_items (invoice_no, medicine_id, quantity, price) VALUES (%s, %s, %s, %s)",
                               (order_id, med_id, qty, price))
                cursor.execute("UPDATE pharmacy_medicines SET stock = stock - %s WHERE pharmacy_id = %s AND medicine_id = %s",
                               (qty, pharmacy_id, med_id))
        
        conn.commit()
        return jsonify({"success": True, "message": "Bill generated successfully", "order_id": order_id})
        
    except Exception as e:
        print(f"Error generating bill: {e}")
        if conn: conn.rollback()
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        if conn: conn.close()

@app.route("/update_offline_bill", methods=["POST"])
def update_offline_bill():
    if "email" not in session or session.get("user_type") != "Pharmacy":
        return jsonify({"success": False, "message": "Unauthorized"}), 401
    
    data = request.json
    invoice_no = data.get("invoiceNo")
    customer_name = data.get("customerName")
    customer_mobile = data.get("contact")
    customer_address = data.get("address")
    total_amount = data.get("totalAmount")
    payment_mode = data.get("paymentMode")
    items = data.get("items")
    
    # Validation
    is_valid, msg = validate_offline_bill_input(data, is_update=True)
    if not is_valid:
        return jsonify({"success": False, "message": msg}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500
        
    try:
        cursor = conn.cursor(dictionary=True)
        # Get Pharmacy ID
        cursor.execute("SELECT id FROM users WHERE email = %s", (session["email"],))
        pharmacy = cursor.fetchone()
        if not pharmacy:
            return jsonify({"success": False, "message": "Pharmacy not found"}), 404
        pharmacy_id = pharmacy['id']

        # 1. Revert Old Stock
        cursor.execute("SELECT medicine_id, quantity FROM order_items WHERE invoice_no = %s", (invoice_no,))
        old_items = cursor.fetchall()
        for old_item in old_items:
            cursor.execute("UPDATE pharmacy_medicines SET stock = stock + %s WHERE pharmacy_id = %s AND medicine_id = %s",
                           (old_item['quantity'], pharmacy_id, old_item['medicine_id']))

        # 2. Update Order Details
        cursor.execute("""
            UPDATE orders 
            SET customer_name = %s, customer_mobile = %s, customer_address = %s, total_amount = %s, payment_mode = %s
            WHERE invoice_no = %s AND pharmacy_id = %s
        """, (customer_name, customer_mobile, customer_address, total_amount, payment_mode, invoice_no, pharmacy_id))

        # 3. Delete Old Items
        cursor.execute("DELETE FROM order_items WHERE invoice_no = %s", (invoice_no,))

        # 4. Insert New Items and Deduct Stock
        for item in items:
            med_id = item.get('med_id')
            qty = int(item.get('qty'))
            price = float(item.get('rate'))
            
            if med_id:
                cursor.execute("INSERT INTO order_items (invoice_no, medicine_id, quantity, price) VALUES (%s, %s, %s, %s)",
                               (invoice_no, med_id, qty, price))
                cursor.execute("UPDATE pharmacy_medicines SET stock = stock - %s WHERE pharmacy_id = %s AND medicine_id = %s",
                               (qty, pharmacy_id, med_id))
        
        conn.commit()
        return jsonify({"success": True, "message": "Bill updated successfully"})
        
    except Exception as e:
        print(f"Error updating bill: {e}")
        if conn: conn.rollback()
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        if conn: conn.close()

@app.route("/delete_offline_bill/<int:order_id>", methods=["DELETE"])
def delete_offline_bill(order_id):
    if "email" not in session or session.get("user_type") != "Pharmacy":
        return jsonify({"success": False, "message": "Unauthorized"}), 401
    
    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500
        
    try:
        cursor = conn.cursor(dictionary=True)
        # Get Pharmacy ID
        cursor.execute("SELECT id FROM users WHERE email = %s", (session["email"],))
        pharmacy = cursor.fetchone()
        if not pharmacy:
            return jsonify({"success": False, "message": "Pharmacy not found"}), 404
        pharmacy_id = pharmacy['id']

        # Verify bill belongs to pharmacy
        cursor.execute("SELECT invoice_no FROM orders WHERE invoice_no = %s AND pharmacy_id = %s", (order_id, pharmacy_id))
        order = cursor.fetchone()
        
        if not order:
            return jsonify({"success": False, "message": "Bill not found or unauthorized"}), 404

        # 1. Revert Stock (Add quantity back to pharmacy_medicines)
        cursor.execute("SELECT medicine_id, quantity FROM order_items WHERE invoice_no = %s", (order_id,))
        order_items = cursor.fetchall()
        
        for item in order_items:
            cursor.execute("UPDATE pharmacy_medicines SET stock = stock + %s WHERE pharmacy_id = %s AND medicine_id = %s",
                           (item['quantity'], pharmacy_id, item['medicine_id']))

        # 2. Delete Order Items then Order
        cursor.execute("DELETE FROM order_items WHERE invoice_no = %s", (order_id,))
        cursor.execute("DELETE FROM orders WHERE invoice_no = %s AND pharmacy_id = %s", (order_id, pharmacy_id))
        
        conn.commit()
        return jsonify({"success": True, "message": "Bill deleted and stock restored successfully"})
        
    except Exception as e:
        print(f"Error deleting bill: {e}")
        if conn: conn.rollback()
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        if conn: conn.close()

@app.route("/validate_pincode", methods=["POST"])
def validate_pincode_route():
    data = request.json
    pincode = data.get("pincode")

    if not pincode or len(pincode) != 6 or not pincode.isdigit():
        return jsonify({"success": False, "message": "Invalid Pincode format"}), 400

    return jsonify({"success": True, "message": "Valid Pincode"})

@app.route("/get_pharmacies_by_pincode")
def get_pharmacies_by_pincode_route():
    pincode = request.args.get("pincode")
    if not pincode:
        return jsonify([])

    conn = get_db_connection()
    if not conn:
        return jsonify([])

    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT name, address, city, state, pincode FROM users WHERE user_type = 'Pharmacy' AND status = 'Approved' AND pincode = %s", (pincode,))
        pharmacies = cursor.fetchall()
        return jsonify(pharmacies)
    except Exception as e:
        print(f"Error fetching pharmacies by pincode: {e}")
        return jsonify([])
    finally:
        conn.close()

@app.route("/get_medicine_pharmacies")
def get_medicine_pharmacies():
    if "email" not in session:
        return jsonify({"success": False, "message": "Unauthorized"}), 401

    medicine_id = request.args.get("medicine_id")
    pincode = request.args.get("pincode", "")

    if not medicine_id:
        return jsonify([])

    conn = get_db_connection()
    if not conn:
        return jsonify([])

    try:
        cursor = conn.cursor(dictionary=True)
        sql = """
            SELECT u.id as pharmacy_id, u.name, u.city, u.state, u.pincode, u.mobile, u.email,
                   pm.price, pm.stock, pm.exp_date
            FROM pharmacy_medicines pm
            JOIN users u ON pm.pharmacy_id = u.id
            WHERE pm.medicine_id = %s
              AND pm.stock > 0
              AND u.status = 'Approved'
              AND u.user_type = 'Pharmacy'
        """
        params = [medicine_id]
        if pincode:
            sql += " AND u.pincode = %s"
            params.append(pincode)
        sql += " ORDER BY u.name ASC"
        cursor.execute(sql, params)
        results = cursor.fetchall()
        for r in results:
            if r.get('exp_date'):
                r['exp_date'] = str(r['exp_date'])
        return jsonify(results)
    except Exception as e:
        print(f"Error fetching medicine pharmacies: {e}")
        return jsonify([])
    finally:
        conn.close()

@app.route("/place_order", methods=["POST"])
def place_order_route():
    if "email" not in session or session.get("user_type") != "Citizen":
        return jsonify({"success": False, "message": "Unauthorized"}), 401
    
    data = request.json
    items = data.get("items")
    payment_method = data.get("paymentMethod")
    
    if not items or not payment_method:
        return jsonify({"success": False, "message": "Invalid order data"}), 400
    
    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500
    
    try:
        cursor = conn.cursor(dictionary=True)
        # Get User details
        cursor.execute("SELECT id, name, mobile, address FROM users WHERE email = %s", (session["email"],))
        user = cursor.fetchone()
        
        # Group items by pharmacy
        orders_by_pharmacy = {}
        for item in items:
            p_id = item.get('pharmacyId')
            if not p_id: continue
            if p_id not in orders_by_pharmacy:
                orders_by_pharmacy[p_id] = []
            orders_by_pharmacy[p_id].append(item)
            
        if not orders_by_pharmacy:
            return jsonify({"success": False, "message": "No valid items in order. Please clear cart and try again."}), 400
        
        created_order_ids = []
        
        for p_id, p_items in orders_by_pharmacy.items():
            total_amount = sum(float(i['price']) * int(i['qty']) for i in p_items)
            
            # Create Order
            cursor.execute("""
                INSERT INTO orders (pharmacy_id, user_id, customer_name, customer_mobile, customer_address, order_type, status, total_amount, payment_mode, bill_date)
                VALUES (%s, %s, %s, %s, %s, 'online', 'pending', %s, %s, NOW())
            """, (p_id, user['id'], user['name'], user['mobile'], user['address'], total_amount, payment_method))
            
            order_id = cursor.lastrowid
            created_order_ids.append(order_id)
            
            # Insert Items
            for item in p_items:
                cursor.execute("""
                    INSERT INTO order_items (invoice_no, medicine_id, quantity, price)
                    VALUES (%s, %s, %s, %s)
                """, (order_id, item['medId'], item['qty'], item['price']))
                
                # Decrease stock
                cursor.execute("""
                    UPDATE pharmacy_medicines 
                    SET stock = stock - %s 
                    WHERE pharmacy_id = %s AND medicine_id = %s
                """, (item['qty'], p_id, item['medId']))
        
        conn.commit()
        return jsonify({"success": True, "message": "Order placed successfully"})
        
    except Exception as e:
        if conn: conn.rollback()
        print(f"Place order error: {e}")
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        if conn: conn.close()

@app.route("/get_citizen_orders")
def get_citizen_orders():
    if "email" not in session or session.get("user_type") != "Citizen":
        return jsonify([])
        
    conn = get_db_connection()
    if not conn: return jsonify([])
    
    try:
        cursor = conn.cursor(dictionary=True)
        # Get user mobile to match orders
        cursor.execute("SELECT mobile FROM users WHERE email = %s", (session["email"],))
        user = cursor.fetchone()
        if not user: return jsonify([])
        
        # Fetch orders
        # Only fetching orders where order_type is Online (placed by citizen)
        query = """
            SELECT o.*, u.name as pharmacy_name, u.address as pharmacy_address, 
                   (SELECT COUNT(*) FROM order_items WHERE invoice_no = o.invoice_no) as item_count
            FROM orders o
            JOIN users u ON o.pharmacy_id = u.id
            WHERE o.customer_mobile = %s AND o.order_type = 'online'
            ORDER BY o.bill_date DESC
        """
        cursor.execute(query, (user['mobile'],))
        orders = cursor.fetchall()
        
        # Format dates
        for order in orders:
            if order.get('bill_date'):
                order['bill_date'] = str(order['bill_date'])
                
        return jsonify(orders)
    except Exception as e:
        print(f"Error fetching citizen orders: {e}")
        return jsonify([])
    finally:
        conn.close()

@app.route("/get_order_details/<int:order_id>")
def get_order_details(order_id):
    if "email" not in session: return jsonify([])
    
    conn = get_db_connection()
    if not conn: return jsonify([])
    
    try:
        cursor = conn.cursor(dictionary=True)
        query = """
            SELECT oi.*, m.name as medicine_name
            FROM order_items oi
            JOIN medicines m ON oi.medicine_id = m.id
            WHERE oi.invoice_no = %s
        """
        cursor.execute(query, (order_id,))
        items = cursor.fetchall()
        return jsonify(items)
    except Exception as e:
        print(f"Error fetching order details: {e}")
        return jsonify([])
    finally:
        conn.close()

@app.route("/cancel_citizen_order/<int:order_id>", methods=["POST"])
def cancel_citizen_order(order_id):
    if "email" not in session or session.get("user_type") != "Citizen":
        return jsonify({"success": False, "message": "Unauthorized"}), 401
    
    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500
        
    try:
        cursor = conn.cursor(dictionary=True)
        
        # Verify ownership via mobile
        cursor.execute("SELECT mobile FROM users WHERE email = %s", (session["email"],))
        user = cursor.fetchone()
        
        cursor.execute("SELECT * FROM orders WHERE invoice_no = %s AND customer_mobile = %s AND status = 'Pending'", (order_id, user['mobile']))
        order = cursor.fetchone()
        
        if not order:
            return jsonify({"success": False, "message": "Order not found or cannot be cancelled"}), 404
            
        pharmacy_id = order['pharmacy_id']

        # 1. Restore Stock
        cursor.execute("SELECT medicine_id, quantity FROM order_items WHERE invoice_no = %s", (order_id,))
        items = cursor.fetchall()
        
        for item in items:
            cursor.execute("""
                UPDATE pharmacy_medicines 
                SET stock = stock + %s 
                WHERE pharmacy_id = %s AND medicine_id = %s
            """, (item['quantity'], pharmacy_id, item['medicine_id']))

        # 2. Delete Items and Order
        cursor.execute("DELETE FROM order_items WHERE invoice_no = %s", (order_id,))
        cursor.execute("DELETE FROM orders WHERE invoice_no = %s", (order_id,))
        
        conn.commit()
        return jsonify({"success": True, "message": "Order cancelled successfully"})
        
    except Exception as e:
        if conn: conn.rollback()
        print(f"Cancel error: {e}")
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        conn.close()

@app.route("/get_all_orders")
def get_all_orders():
    user_role = session.get("user_type", "")
    if "email" not in session or (user_role and user_role.lower() != "admin") or not user_role:
        return jsonify([])
        
    conn = get_db_connection()
    if not conn: return jsonify([])
    
    try:
        cursor = conn.cursor(dictionary=True)
        # Fetch all online orders with pharmacy details
        query = """
            SELECT o.*, p.name as pharmacy_name, p.mobile as pharmacy_mobile,
                   (SELECT COUNT(*) FROM order_items WHERE invoice_no = o.invoice_no) as item_count
            FROM orders o
            JOIN users p ON o.pharmacy_id = p.id
            WHERE LOWER(o.order_type) = 'online'
            ORDER BY o.bill_date DESC
        """
        cursor.execute(query)
        orders = cursor.fetchall()
        
        if orders:
            # Fetch all items for these orders
            invoice_nos = [str(o['invoice_no']) for o in orders]
            ids_str = ",".join(invoice_nos)
            cursor.execute(f"""
                SELECT oi.*, m.name as medicine_name
                FROM order_items oi
                JOIN medicines m ON oi.medicine_id = m.id
                WHERE oi.invoice_no IN ({ids_str})
            """)
            items = cursor.fetchall()
            
            # Map items to orders
            items_map = {}
            for item in items:
                inv = item['invoice_no']
                if inv not in items_map: items_map[inv] = []
                items_map[inv].append(item)
            
            for o in orders:
                o['items'] = items_map.get(o['invoice_no'], [])
                if o.get('bill_date'):
                    try:
                        o['bill_date'] = o['bill_date'].strftime('%d-%m-%Y')
                    except:
                        o['bill_date'] = str(o['bill_date'])
        
        return jsonify(orders)
    except Exception as e:
        print(f"Error fetching all orders: {e}")
        return jsonify([])
    finally:
        conn.close()

@app.route("/update_order_status/<int:order_id>", methods=["POST"])
def update_order_status(order_id):
    if "email" not in session or session.get("user_type") != "Pharmacy":
        return jsonify({"success": False, "message": "Unauthorized"}), 401
    
    data = request.json
    status = data.get("status")
    
    if not status:
        return jsonify({"success": False, "message": "Status required"}), 400
        
    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500
        
    try:
        cursor = conn.cursor(dictionary=True)
        # Verify pharmacy owns this order (optional but good)
        cursor.execute("SELECT id FROM users WHERE email = %s", (session["email"],))
        pharmacy = cursor.fetchone()
        
        if not pharmacy:
             return jsonify({"success": False, "message": "Pharmacy not found"}), 404
             
        cursor.execute("UPDATE orders SET status = %s WHERE invoice_no = %s AND pharmacy_id = %s", 
                       (status, order_id, pharmacy['id']))
        conn.commit()
        
        if cursor.rowcount > 0:
            return jsonify({"success": True, "message": "Status updated"})
        else:
            return jsonify({"success": False, "message": "Order not found or no change"}), 404
            
    except Exception as e:
        print(f"Update order status error: {e}")
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        conn.close()

if __name__ == "__main__":
    app.run(debug=True)