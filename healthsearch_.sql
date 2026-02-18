-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Feb 18, 2026 at 07:48 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `healthsearch+`
--

-- --------------------------------------------------------

--
-- Table structure for table `medicines`
--

CREATE TABLE `medicines` (
  `id` int(11) NOT NULL,
  `name` varchar(150) NOT NULL,
  `pros` text DEFAULT NULL,
  `cons` text DEFAULT NULL,
  `purpose` text DEFAULT NULL,
  `dosage` varchar(100) DEFAULT NULL,
  `manufacturer` varchar(150) DEFAULT NULL,
  `prescription_required` enum('Yes','No') DEFAULT 'No',
  `category` enum('Tablet','Syrup','Capsule') DEFAULT NULL,
  `image` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `medicines`
--

INSERT INTO `medicines` (`id`, `name`, `pros`, `cons`, `purpose`, `dosage`, `manufacturer`, `prescription_required`, `category`, `image`, `created_at`, `updated_at`) VALUES
(1, 'Paracetamol 500mg', 'Reduces fever and mild pain', 'Liver damage if overdosed', 'Fever and body pain', '1 tablet every 6 hours', 'Cipla', 'No', 'Tablet', 'Assests/medicine_image/Paracetamol_500mg.jpg', '2026-02-16 15:22:17', '2026-02-16 15:22:17'),
(2, 'Ibuprofen 400mg', 'Pain relief and anti-inflammatory', 'Stomach irritation', 'Headache, muscle pain', '1 tablet after food', 'Sun Pharma', 'No', 'Tablet', 'Assests/medicine_image/Ibuprofen_400mg.jpg', '2026-02-16 15:22:17', '2026-02-16 15:22:17'),
(3, 'Amoxicillin 500mg', 'Treats bacterial infections', 'Allergic reactions', 'Bacterial infections', '1 capsule every 8 hours', 'Mankind', 'Yes', 'Capsule', 'Assests/medicine_image/Amoxicillin_500mg.jpg', '2026-02-16 15:22:17', '2026-02-16 15:22:17'),
(4, 'Cetirizine 10mg', 'Relieves allergy symptoms', 'Drowsiness', 'Allergy and cold', '1 tablet daily', 'Dr. Reddy\'s', 'No', 'Tablet', 'Assests/medicine_image/Cetirizine_10mg.jpg', '2026-02-16 15:22:17', '2026-02-16 15:22:17'),
(5, 'Azithromycin 500mg', 'Treats infections', 'Nausea, diarrhea', 'Bacterial infections', '1 tablet daily for 3 days', 'Lupin', 'Yes', 'Tablet', 'Assests/medicine_image/Azithromycin_500mg.jpg', '2026-02-16 15:22:17', '2026-02-16 15:22:17'),
(6, 'ORS Powder', 'Prevents dehydration', 'Rare side effects', 'Dehydration and diarrhea', 'Mix with 1L water', 'Dabur', 'No', 'Syrup', 'Assests/medicine_image/ORS_Powder.jpg', '2026-02-16 15:22:17', '2026-02-16 15:22:17'),
(7, 'Cough Syrup DX', 'Relieves dry cough', 'Sleepiness', 'Dry cough', '10ml twice daily', 'Benadryl', 'No', 'Syrup', 'Assests/medicine_image/Cough_Syrup_DX.jpg', '2026-02-16 15:22:17', '2026-02-16 15:22:17'),
(8, 'Metformin 500mg', 'Controls blood sugar', 'Stomach upset', 'Type 2 Diabetes', '1 tablet after meal', 'Glenmark', 'Yes', 'Tablet', 'Assests/medicine_image/Metformin_500mg.jpg', '2026-02-16 15:22:17', '2026-02-16 15:22:17'),
(9, 'Pantoprazole 40mg', 'Reduces stomach acid', 'Headache', 'Acidity and GERD', '1 tablet before breakfast', 'Torrent', 'No', 'Tablet', 'Assests/medicine_image/Pantoprazole_40mg.jpg', '2026-02-16 15:22:17', '2026-02-16 15:37:54'),
(10, 'Vitamin C 500mg', 'Boosts immunity', 'Mild stomach discomfort', 'Vitamin deficiency', '1 tablet daily', 'Himalaya', 'No', 'Tablet', 'Assests/medicine_image/Vitamin_C_500mg.jpg', '2026-02-16 15:22:17', '2026-02-16 15:22:17');

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `invoice_no` int(11) NOT NULL,
  `pharmacy_id` int(11) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `customer_name` varchar(100) NOT NULL,
  `customer_mobile` char(10) NOT NULL,
  `customer_address` text NOT NULL,
  `order_type` enum('online','offline') NOT NULL,
  `bill_date` date DEFAULT curdate(),
  `status` enum('pending','paid','delivered','') NOT NULL,
  `total_amount` decimal(10,2) NOT NULL,
  `payment_mode` enum('Cash','UPI','','') DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `orders`
--

INSERT INTO `orders` (`invoice_no`, `pharmacy_id`, `user_id`, `customer_name`, `customer_mobile`, `customer_address`, `order_type`, `bill_date`, `status`, `total_amount`, `payment_mode`) VALUES
(4, 3, NULL, 'Ved', '9328832108', 'Ahmedabad', 'offline', '2026-02-18', 'paid', 173.00, 'Cash'),
(7, 8, 2, 'Vasu', '9601070101', 'Ahmedabad', 'online', '2026-02-18', 'delivered', 15.00, 'Cash'),
(9, 8, 2, 'Vasu', '9601070101', 'Ahmedabad', 'online', '2026-02-18', 'pending', 30.00, 'UPI');

-- --------------------------------------------------------

--
-- Table structure for table `order_items`
--

CREATE TABLE `order_items` (
  `id` int(11) NOT NULL,
  `invoice_no` int(6) NOT NULL,
  `medicine_id` int(11) NOT NULL,
  `quantity` int(11) NOT NULL CHECK (`quantity` > 0),
  `price` decimal(10,2) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `order_items`
--

INSERT INTO `order_items` (`id`, `invoice_no`, `medicine_id`, `quantity`, `price`, `created_at`) VALUES
(8, 4, 3, 1, 70.50, '2026-02-18 14:55:27'),
(9, 4, 4, 5, 20.50, '2026-02-18 14:55:27'),
(12, 7, 4, 1, 15.00, '2026-02-18 16:34:31'),
(14, 9, 4, 2, 15.00, '2026-02-18 18:17:40');

-- --------------------------------------------------------

--
-- Table structure for table `pharmacy_medicines`
--

CREATE TABLE `pharmacy_medicines` (
  `pharmacy_id` int(11) NOT NULL,
  `medicine_id` int(11) NOT NULL,
  `mfg_date` date DEFAULT NULL,
  `exp_date` date DEFAULT NULL,
  `price` decimal(10,2) NOT NULL,
  `stock` int(11) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `pharmacy_medicines`
--

INSERT INTO `pharmacy_medicines` (`pharmacy_id`, `medicine_id`, `mfg_date`, `exp_date`, `price`, `stock`, `created_at`, `updated_at`) VALUES
(3, 3, '2026-01-01', '2027-12-01', 70.50, 99, '2026-02-18 12:31:13', '2026-02-18 16:55:58'),
(3, 4, '2025-12-01', '2027-05-01', 20.50, 115, '2026-02-18 12:47:49', '2026-02-18 14:55:27'),
(8, 3, '2026-02-01', '2026-12-01', 65.50, 50, '2026-02-18 15:00:26', '2026-02-18 18:17:52'),
(8, 4, '2026-01-01', '2027-01-01', 15.00, 72, '2026-02-18 15:00:42', '2026-02-18 18:17:40'),
(8, 5, '2025-12-01', '2027-09-01', 85.00, 45, '2026-02-18 17:24:23', '2026-02-18 17:24:23');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `user_type` varchar(10) NOT NULL,
  `status` varchar(8) NOT NULL DEFAULT 'pending',
  `mobile` char(10) DEFAULT NULL,
  `license_number` varchar(12) DEFAULT 'NA',
  `document` varchar(255) DEFAULT 'NA',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `address` varchar(255) DEFAULT NULL,
  `city` varchar(50) DEFAULT NULL,
  `state` varchar(50) DEFAULT NULL,
  `pincode` int(6) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password`, `user_type`, `status`, `mobile`, `license_number`, `document`, `created_at`, `updated_at`, `address`, `city`, `state`, `pincode`) VALUES
(1, 'Admin', 'admin@gmail.com', 'scrypt:32768:8:1$lT5ynD8y8NzKRnNz$822515cae30f76e60f75539cb35a36b3aa96b60db1c1fd8f53684a524fb38f743d4dfcfbe179adc81646a1ca8ecbb9ed585ae33dba0a183138c261973bbb7668', 'Admin', 'Approved', '', NULL, NULL, '2026-02-13 03:02:20', '2026-02-18 15:23:54', NULL, NULL, NULL, NULL),
(2, 'Vasu', 'vasumiyani2007@gmail.com', 'scrypt:32768:8:1$leSYYauu6SgyZ0KQ$43908c1302f06629ad67c10f3128aa38189f287dc866ec1ef1fef4035eb619b207c045165c0a8777aeb2c7ea9410e39720fb7d87e9621cafdc99296539f2ebb7', 'Citizen', 'Approved', '9601070101', NULL, NULL, '2026-02-13 03:03:41', '2026-02-18 15:23:59', 'Ahmedabad', 'Ahmedabad', 'Gujarat', 380054),
(3, 'ABC pharmacy', 'abcpharmacy@gmail.com', 'scrypt:32768:8:1$wpu8Y5otW2JViNFs$067e09e54e33235da82ecc1a23657f2fa9267c95af50654341a57d22058097edb2c806d7e06ee447bb368478fcfd0be9dd03bb2517458b8e3a4529de1203e90b', 'Pharmacy', 'Approved', '9558113977', '000001GJ2026', 'Assests/document/1770972587_1221309.jpg', '2026-02-13 03:19:50', '2026-02-18 15:29:33', 'Thaltej Metro Station', 'Ahmedabad', 'Gujarat', 380054),
(6, 'Raj', 'raj@gmail.com', 'scrypt:32768:8:1$dVECaN3y9ZjpvA0l$f26c2d050ad6dd79c39d7d27e0b703f9d5c5f94649c5d5fa9f42b519fb2e9465027357e90ffb32db20300931568efb927dd38cf10df911cc8cec6c28f3f53694', 'Citizen', 'Approved', NULL, '', NULL, '2026-02-18 10:24:23', '2026-02-18 15:23:56', NULL, NULL, NULL, NULL),
(8, 'XYZ Pharmacy', 'xyzpharmacy@gmail.com', 'scrypt:32768:8:1$QdScfWQN1JDZAkJ4$204d667605be96ab74f1fcd4786252940af95295e1fe1de19cfcec52bc5da1e83f40d5a9265cbef2ddf7cfcfc5960fbeb9a59dc05273f019338c17df195b63d7', 'Pharmacy', 'Approved', '9328832108', '000002GJ2025', 'Assests/document/1771426730_1770972587_1221309.jpg', '2026-02-18 14:58:53', '2026-02-18 15:00:04', 'Ahmedabad', 'Ahmedabad', 'Gujarat', 380054);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `medicines`
--
ALTER TABLE `medicines`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`invoice_no`),
  ADD KEY `pharmacy_id` (`pharmacy_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `order_items`
--
ALTER TABLE `order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `medicine_id` (`medicine_id`),
  ADD KEY `invoice_no` (`invoice_no`) USING BTREE;

--
-- Indexes for table `pharmacy_medicines`
--
ALTER TABLE `pharmacy_medicines`
  ADD UNIQUE KEY `pharmacy_id` (`pharmacy_id`,`medicine_id`),
  ADD KEY `medicine_id` (`medicine_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `medicines`
--
ALTER TABLE `medicines`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `orders`
--
ALTER TABLE `orders`
  MODIFY `invoice_no` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `order_items`
--
ALTER TABLE `order_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`pharmacy_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `orders_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`invoice_no`) REFERENCES `orders` (`invoice_no`) ON DELETE CASCADE,
  ADD CONSTRAINT `order_items_ibfk_2` FOREIGN KEY (`medicine_id`) REFERENCES `medicines` (`id`);

--
-- Constraints for table `pharmacy_medicines`
--
ALTER TABLE `pharmacy_medicines`
  ADD CONSTRAINT `pharmacy_medicines_ibfk_1` FOREIGN KEY (`pharmacy_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `pharmacy_medicines_ibfk_2` FOREIGN KEY (`medicine_id`) REFERENCES `medicines` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
