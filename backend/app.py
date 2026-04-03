from flask import Flask, render_template, Response, jsonify, send_file
import cv2
import os
import numpy as np
import csv
import time

app = Flask(__name__, template_folder="../frontend/templates")

# =========================
# MEMORY
# =========================
marked_names = {}

# =========================
# LOAD DATASET
# =========================
def load_dataset():
    dataset_path = r"D:\smart  attendance system\dataset"

    images = []
    labels = []
    label_map = {}
    current_label = 0

    for person_name in os.listdir(dataset_path):
        person_path = os.path.join(dataset_path, person_name)

        if not os.path.isdir(person_path):
            continue

        label_map[current_label] = person_name

        for img_name in os.listdir(person_path):
            img_path = os.path.join(person_path, img_name)
            img = cv2.imread(img_path, cv2.IMREAD_GRAYSCALE)

            if img is None:
                continue

            img = cv2.GaussianBlur(img, (5, 5), 0)
            img = cv2.equalizeHist(img)
            img = cv2.resize(img, (100, 100))

            images.append(img)
            labels.append(current_label)

        current_label += 1

    return images, labels, label_map


# =========================
# TRAIN MODEL
# =========================
def train_model(images, labels):
    model = cv2.face.LBPHFaceRecognizer_create()
    model.train(images, np.array(labels))
    return model


images, labels, label_map = load_dataset()
model = train_model(images, labels)

camera = cv2.VideoCapture(0)

# =========================
# MARK ATTENDANCE
# =========================
def mark_attendance(name):
    file_path = "../attendance/attendance.csv"
    os.makedirs("../attendance", exist_ok=True)

    if not os.path.exists(file_path):
        with open(file_path, 'w', newline='') as f:
            writer = csv.writer(f)
            writer.writerow(["Name", "Date", "Time"])

    from datetime import datetime
    now = datetime.now()
    date_str = now.strftime("%Y-%m-%d")
    time_str = now.strftime("%H:%M:%S")

    records = []

    with open(file_path, 'r') as f:
        reader = csv.reader(f)
        next(reader, None)
        for row in reader:
            if row:
                records.append((row[0].lower(), row[1]))

    if (name.lower(), date_str) not in records:
        with open(file_path, 'a', newline='') as f:
            writer = csv.writer(f)
            writer.writerow([name, date_str, time_str])

        print(f"✅ Attendance marked for {name}")


# =========================
# BARCODE FUNCTION (Using OpenCV Native)
# =========================
barcode_detector = cv2.barcode_BarcodeDetector()

def detect_barcode(frame):
    # retval is a boolean, decoded_info contains the text, corners are the box coordinates
    retval, decoded_info, decoded_type, corners = barcode_detector.detectAndDecode(frame)
    
    # If a barcode is found and successfully decoded
    if retval and len(decoded_info) > 0 and decoded_info[0]:
        data = decoded_info[0]
        
        # Calculate bounding box (x, y, w, h) from corners
        pts = np.int32(corners[0])
        x, y, w, h = cv2.boundingRect(pts)
        
        return data, (x, y, w, h)

    return None, None


# =========================
# VIDEO STREAM
# =========================
def generate_frames():
    face_cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
    )

    global marked_names

    while True:
        success, frame = camera.read()
        if not success:
            break

        # 🔥 BARCODE FIRST
        barcode_data, rect = detect_barcode(frame)

        if barcode_data:
            x, y, w, h = rect

            cv2.rectangle(frame, (x, y), (x+w, y+h), (255, 0, 0), 2)
            cv2.putText(frame, f"Barcode: {barcode_data}", (x, y-10),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 0, 0), 2)

            current_time = time.time()

            if barcode_data not in marked_names or (current_time - marked_names[barcode_data]) > 10:
                mark_attendance(barcode_data)
                marked_names[barcode_data] = current_time

        else:
            # 🔥 FACE RECOGNITION
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            faces = face_cascade.detectMultiScale(gray, 1.3, 5)

            for (x, y, w, h) in faces:
                face = gray[y:y+h, x:x+w]

                face = cv2.GaussianBlur(face, (5, 5), 0)
                face = cv2.equalizeHist(face)
                face = cv2.resize(face, (100, 100))

                label, confidence = model.predict(face)
                name = label_map.get(label, "Unknown")

                if confidence < 50:
                    display_name = f"{name} ({int(confidence)})"
                    current_time = time.time()

                    if name not in marked_names or (current_time - marked_names[name]) > 10:
                        mark_attendance(name)
                        marked_names[name] = current_time
                else:
                    display_name = "Unknown"

                cv2.rectangle(frame, (x, y), (x+w, y+h), (0, 255, 0), 2)
                cv2.putText(frame, display_name, (x, y-10),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2)

        ret, buffer = cv2.imencode('.jpg', frame)
        frame = buffer.tobytes()

        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + frame + b'\r\n')


# =========================
# ROUTES
# =========================
@app.route('/')
def index():
    return render_template('index.html')


@app.route('/video')
def video():
    return Response(generate_frames(),
                    mimetype='multipart/x-mixed-replace; boundary=frame')


@app.route('/attendance')
def attendance():
    data = []
    file_path = "../attendance/attendance.csv"

    if not os.path.exists(file_path):
        return jsonify(data)

    with open(file_path, 'r') as f:
        reader = csv.reader(f)
        next(reader, None)

        for row in reader:
            if row:
                data.append({
                    "name": row[0],
                    "date": row[1],
                    "time": row[2]
                })

    return jsonify(data)


@app.route('/download')
def download():
    return send_file("../attendance/attendance.csv", as_attachment=True)


# =========================
# RUN
# =========================
if __name__ == "__main__":
    app.run(debug=True)