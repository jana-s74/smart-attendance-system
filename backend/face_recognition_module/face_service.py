import cv2

def run_face_detection():
    cap = cv2.VideoCapture(0)

    # Load face detector ONCE (not inside loop ⚡)
    face_cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
    )

    print("👁️ Face detection started... Press ENTER to exit")

    while True:
        ret, frame = cap.read()

        # Safety check
        if not ret or frame is None:
            print("Camera error ❌")
            break

        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

        faces = face_cascade.detectMultiScale(
            gray,
            scaleFactor=1.3,
            minNeighbors=5
        )

        for (x, y, w, h) in faces:
            cv2.rectangle(frame, (x, y), (x+w, y+h), (0, 255, 0), 2)

        cv2.imshow("Face Detection", frame)

        # Only ENTER key to exit
        if cv2.waitKey(1) == 13:
            break

    cap.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    run_face_detection()