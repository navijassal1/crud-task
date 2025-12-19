/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

# ------------------------------------------------------------
# SCHEMA DUMP FOR TABLE: categories
# ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `categories` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) DEFAULT NULL,
  `category_name` varchar(255) DEFAULT NULL,
  `slug` varchar(255) NOT NULL,
  `file_src` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `categories_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB AUTO_INCREMENT = 6 DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

# ------------------------------------------------------------
# SCHEMA DUMP FOR TABLE: sub_categories
# ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `sub_categories` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `category_id` int(11) DEFAULT NULL,
  `sub_category_name` varchar(255) DEFAULT NULL,
  `slug` varchar(255) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `category_id` (`category_id`),
  CONSTRAINT `sub_categories_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB AUTO_INCREMENT = 8 DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

# ------------------------------------------------------------
# SCHEMA DUMP FOR TABLE: sub_category_images
# ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `sub_category_images` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `sub_category_id` int(11) DEFAULT NULL,
  `file_src` varchar(255) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `sub_category_id` (`sub_category_id`),
  CONSTRAINT `sub_category_images_ibfk_1` FOREIGN KEY (`sub_category_id`) REFERENCES `sub_categories` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB AUTO_INCREMENT = 28 DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

# ------------------------------------------------------------
# SCHEMA DUMP FOR TABLE: user_devices
# ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `user_devices` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) DEFAULT NULL,
  `access_token` varchar(255) DEFAULT NULL,
  `refresh_token` varchar(255) DEFAULT NULL,
  `device_id` varchar(255) DEFAULT NULL,
  `device_type` varchar(255) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE = InnoDB AUTO_INCREMENT = 2 DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

# ------------------------------------------------------------
# SCHEMA DUMP FOR TABLE: users
# ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `first_name` varchar(255) DEFAULT NULL,
  `last_name` varchar(255) DEFAULT NULL,
  `slug` varchar(255) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `file_src` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE = InnoDB AUTO_INCREMENT = 4 DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

# ------------------------------------------------------------
# DATA DUMP FOR TABLE: categories
# ------------------------------------------------------------

INSERT INTO
  `categories` (
    `id`,
    `user_id`,
    `category_name`,
    `slug`,
    `file_src`,
    `is_active`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    4,
    1,
    'food',
    'food',
    '/category-images/defalultjwhf1ceT6nkmZH4EixUsQ1765009335.png',
    1,
    '2025-12-06 08:22:15',
    '2025-12-06 08:22:15',
    NULL
  );
INSERT INTO
  `categories` (
    `id`,
    `user_id`,
    `category_name`,
    `slug`,
    `file_src`,
    `is_active`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    5,
    1,
    'electronics',
    'electronics',
    '/category-images/apple-iphone-17-mobileCNKf7nSCC_O5WhStwHuzQ1765009346.webp',
    1,
    '2025-12-06 08:22:26',
    '2025-12-06 08:22:26',
    NULL
  );

# ------------------------------------------------------------
# DATA DUMP FOR TABLE: sub_categories
# ------------------------------------------------------------

INSERT INTO
  `sub_categories` (
    `id`,
    `category_id`,
    `sub_category_name`,
    `slug`,
    `description`,
    `is_active`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    5,
    5,
    'iphone',
    'iphone',
    'iphone in amazing',
    1,
    '2025-12-06 08:22:45',
    '2025-12-06 08:22:45',
    NULL
  );
INSERT INTO
  `sub_categories` (
    `id`,
    `category_id`,
    `sub_category_name`,
    `slug`,
    `description`,
    `is_active`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    6,
    5,
    'mi',
    'mi',
    'mi is amazing',
    1,
    '2025-12-06 08:22:56',
    '2025-12-06 08:22:56',
    NULL
  );
INSERT INTO
  `sub_categories` (
    `id`,
    `category_id`,
    `sub_category_name`,
    `slug`,
    `description`,
    `is_active`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    7,
    4,
    'italian',
    'italian',
    'italian is amazing',
    1,
    '2025-12-06 08:23:14',
    '2025-12-06 08:23:14',
    NULL
  );

# ------------------------------------------------------------
# DATA DUMP FOR TABLE: sub_category_images
# ------------------------------------------------------------

INSERT INTO
  `sub_category_images` (
    `id`,
    `sub_category_id`,
    `file_src`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    19,
    5,
    '/sub-category-images/defalultqq5f8ye0c8wpHPCdd7s5r1765009365.png',
    '2025-12-06 08:22:46',
    '2025-12-06 08:22:46',
    NULL
  );
INSERT INTO
  `sub_category_images` (
    `id`,
    `sub_category_id`,
    `file_src`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    20,
    5,
    '/sub-category-images/emoura_ai_logoMFJo9OsMJeuOXRin0MRcJ1765009365.png',
    '2025-12-06 08:22:46',
    '2025-12-06 08:22:46',
    NULL
  );
INSERT INTO
  `sub_category_images` (
    `id`,
    `sub_category_id`,
    `file_src`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    21,
    5,
    '/sub-category-images/meesho_account_detailsX68TPzomXY5LYErSognUN1765009365.png',
    '2025-12-06 08:22:46',
    '2025-12-06 08:22:46',
    NULL
  );
INSERT INTO
  `sub_category_images` (
    `id`,
    `sub_category_id`,
    `file_src`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    22,
    6,
    '/sub-category-images/defalult1ivt0WZXCxC4Fux6HLRZ41765009376.png',
    '2025-12-06 08:22:56',
    '2025-12-06 08:22:56',
    NULL
  );
INSERT INTO
  `sub_category_images` (
    `id`,
    `sub_category_id`,
    `file_src`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    23,
    6,
    '/sub-category-images/emoura_ai_logo4JassuaW0WwOiECWv6cef1765009376.png',
    '2025-12-06 08:22:56',
    '2025-12-06 08:22:56',
    NULL
  );
INSERT INTO
  `sub_category_images` (
    `id`,
    `sub_category_id`,
    `file_src`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    24,
    6,
    '/sub-category-images/meesho_account_detailskAtNrGsNTJGQZ0-M_Q5RO1765009376.png',
    '2025-12-06 08:22:56',
    '2025-12-06 08:22:56',
    NULL
  );
INSERT INTO
  `sub_category_images` (
    `id`,
    `sub_category_id`,
    `file_src`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    25,
    7,
    '/sub-category-images/defalultmCOEUR2pLNmhnq9Gd2sFo1765009394.png',
    '2025-12-06 08:23:14',
    '2025-12-06 08:23:14',
    NULL
  );
INSERT INTO
  `sub_category_images` (
    `id`,
    `sub_category_id`,
    `file_src`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    26,
    7,
    '/sub-category-images/emoura_ai_logoCR_ZsyHy_wzhlhUoqYj3V1765009394.png',
    '2025-12-06 08:23:14',
    '2025-12-06 08:23:14',
    NULL
  );
INSERT INTO
  `sub_category_images` (
    `id`,
    `sub_category_id`,
    `file_src`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    27,
    7,
    '/sub-category-images/meesho_account_details6pE1k3riQ_z3N7WfC7B3D1765009394.png',
    '2025-12-06 08:23:14',
    '2025-12-06 08:23:14',
    NULL
  );

# ------------------------------------------------------------
# DATA DUMP FOR TABLE: user_devices
# ------------------------------------------------------------

INSERT INTO
  `user_devices` (
    `id`,
    `user_id`,
    `access_token`,
    `refresh_token`,
    `device_id`,
    `device_type`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    1,
    1,
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJuYXZkZWVwQGdtYWlsLmNvbSIsImlhdCI6MTc2NTAwNDQzOCwiZXhwIjoxNzY1MDkwODM4fQ.1VciKMFrDeOldJFbhZMXXuMr_zx-THtJwvv3uqVTmw0',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJuYXZkZWVwQGdtYWlsLmNvbSIsImlhdCI6MTc2NTAwNDQzOCwiZXhwIjoxNzY3NTk2NDM4fQ.HvRUsdk97MnT_c_hA9fXfGa21GV22uDXJQSqfz1K02c',
    'cc23b119-8c70-4fa0-9230-b1e9f8263949',
    'Android',
    '2025-12-06 07:00:38',
    '2025-12-06 07:00:38',
    NULL
  );

# ------------------------------------------------------------
# DATA DUMP FOR TABLE: users
# ------------------------------------------------------------

INSERT INTO
  `users` (
    `id`,
    `first_name`,
    `last_name`,
    `slug`,
    `email`,
    `password`,
    `file_src`,
    `is_active`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    1,
    'navdeep singh',
    'jassal',
    'navi_jassal',
    'navdeep@gmail.com',
    '$2b$10$PYp2fpN/8GNupqvvsC4/qeGudj9lzSLcA3HWGNlPO6zF5QjBlGBKm',
    '/user-images/apple-iphone-15-pro-max9wq-7XSRhjZsXzHI3ijQI1765006250.webp',
    1,
    '2025-12-06 07:00:03',
    '2025-12-06 08:20:21',
    NULL
  );
INSERT INTO
  `users` (
    `id`,
    `first_name`,
    `last_name`,
    `slug`,
    `email`,
    `password`,
    `file_src`,
    `is_active`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    2,
    'navdeep',
    'jassal',
    'navi_jassal1',
    'navdeep1@gmail.com',
    '$2b$10$ySHaP5OjMTE.Sq8ixRX3bun/IHOs86P3qArA2Gv71Xgep/aCujvxu',
    '/user-images/apple-iphone-17-mobileI11Slm3BvtvQ4i2T5auf31765006439.webp',
    1,
    '2025-12-06 07:33:27',
    '2025-12-06 07:33:59',
    NULL
  );
INSERT INTO
  `users` (
    `id`,
    `first_name`,
    `last_name`,
    `slug`,
    `email`,
    `password`,
    `file_src`,
    `is_active`,
    `created_at`,
    `updated_at`,
    `deleted_at`
  )
VALUES
  (
    3,
    'ravinder',
    'kaur',
    'ravinder_kaur',
    'ravinder@gmail.com',
    '$2b$10$6/aGT5RlNih7/.aXlWMXzuC0itaJKkpMaBP.iNdImLCBm90c/J1/u',
    '/user-images/defalultV6xGbZ1DaL-WEVMOaQ8aT1765022842.png',
    1,
    '2025-12-06 12:07:22',
    '2025-12-06 12:07:22',
    NULL
  );

/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;
/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
