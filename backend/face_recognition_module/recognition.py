import cv2
import os
import numpy as np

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

            img = cv2.resize(img, (100, 100))

            images.append(img)
            labels.append(current_label)

        current_label += 1

    return images, labels, label_map


def train_model(images, labels):
    print("🧠 Training model...")

    model = cv2.face.LBPHFaceRecognizer_create()
    model.train(images, np.array(labels))

    print("✅ Training complete")

    return model


def run_recognition():
    print("🚀 Starting recognition...")

    images, labels, label_map = load_dataset()

    print(f"✅ Loaded images: {len(images)}")

    if len(images) == 0:
        print("❌ No dataset found")
        return

    model = train_model(images, labels)

    cap = cv2.VideoCapture(0)

    face_cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
    )

    while True:
        ret, frame = cap.read()

        if not ret or frame is None:
            print("Camera error ❌")
            break

        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

        faces = face_cascade.detectMultiScale(gray, 1.3, 5)

        for (x, y, w, h) in faces:
            face = gray[y:y+h, x:x+w]
            face = cv2.resize(face, (100, 100))

            label, confidence = model.predict(face)

            name = label_map.get(label, "Unknown")

            if confidence < 80:
                display_name = name
            else:
                display_name = "Unknown"

            cv2.rectangle(frame, (x, y), (x+w, y+h), (0, 255, 0), 2)
            cv2.putText(frame, display_name, (x, y-10),
                        cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)

        cv2.imshow("Face Recognition", frame)

        if cv2.waitKey(1) == 13:
            break

    cap.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    run_recognition()