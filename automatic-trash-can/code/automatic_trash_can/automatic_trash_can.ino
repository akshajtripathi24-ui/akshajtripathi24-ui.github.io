#include <Servo.h>

// Initialize the Servo object
Servo myServo;

// Pin definitions
const int trigPin2 = 5;  // Desk sensor Trig
const int echoPin2 = 6;  // Desk sensor Echo
const int servoPin = 3;

void setup() {
  // Set sensor pins
  pinMode(trigPin2, OUTPUT);
  pinMode(echoPin2, INPUT);
  
  // Attach servo and start with the lid closed (0 degrees)
  myServo.attach(servoPin);
  myServo.write(0);    // 0 degrees = closed, the same as in loop()
}

// Function to measure distance from the desk sensor
int getDistance(int trig, int echo) {
  digitalWrite(trig, LOW);
  delayMicroseconds(2);
  digitalWrite(trig, HIGH);
  delayMicroseconds(10);
  digitalWrite(trig, LOW);
  long duration = pulseIn(echo, HIGH);
  return duration * 0.034 / 2;
}

void loop() {
  // Measure distance from the desk sensor
  int dist2 = getDistance(trigPin2, echoPin2);

  // If sensor detects a hand within 5cm
  if (dist2 > 0 && dist2 < 5) {
    myServo.write(150);       // Open the lid to 150 degrees
    delay(5000);             // Keep open for 5 seconds
    
    myServo.write(0);        // Close to 0 degrees
    delay(1000);             // Pause
  } else {
    myServo.write(0);        // Keep closed at 0 degrees
  }
  
  delay(100); // To keep the loop smooth
}
