-- Trip Expense Splitter — initial schema
-- Runs automatically on first MySQL container startup.

CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  display_name  VARCHAR(100) NOT NULL,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE trips (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  name               VARCHAR(200) NOT NULL,
  base_currency      CHAR(3) NOT NULL DEFAULT 'USD',
  created_by_user_id INT NOT NULL,
  created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by_user_id) REFERENCES users(id)
);

CREATE TABLE trip_members (
  trip_id INT NOT NULL,
  user_id INT NOT NULL,
  PRIMARY KEY (trip_id, user_id),
  FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE expenses (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  trip_id         INT NOT NULL,
  title           VARCHAR(200) NOT NULL,
  amount          DECIMAL(10, 2) NOT NULL,
  currency        CHAR(3) NOT NULL,
  amount_in_base  DECIMAL(10, 2) NOT NULL,
  exchange_rate   DECIMAL(12, 6) NOT NULL DEFAULT 1.000000,
  category        ENUM('transportation', 'lodging', 'food', 'activity', 'other') NOT NULL DEFAULT 'other',
  paid_by_user_id INT NOT NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  FOREIGN KEY (paid_by_user_id) REFERENCES users(id)
);
