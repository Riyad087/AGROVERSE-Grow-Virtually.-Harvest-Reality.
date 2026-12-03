
/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `audit_logs` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `actor_id` int(10) unsigned DEFAULT NULL,
  `actor_role` varchar(40) DEFAULT NULL,
  `action` varchar(100) NOT NULL,
  `entity_type` varchar(60) NOT NULL,
  `entity_id` varchar(60) DEFAULT NULL,
  `details_json` longtext DEFAULT NULL,
  `ip_address` varchar(64) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_audit_actor` (`actor_id`),
  KEY `idx_audit_entity` (`entity_type`,`entity_id`),
  KEY `idx_audit_created` (`created_at`),
  CONSTRAINT `fk_audit_actor` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
INSERT INTO `audit_logs` VALUES (1,1,'super_admin','SYSTEM_SEEDED','system','agroverse','{\"farms\":4,\"plots\":14,\"crops\":12,\"cycles\":5}','127.0.0.1','2026-11-28 21:08:43'),(2,5,'customer','USER_LOGIN','user','5',NULL,'127.0.0.1','2026-11-28 21:15:29'),(3,5,'customer','USER_LOGIN','user','5',NULL,'127.0.0.1','2026-11-28 21:25:44'),(4,1,'super_admin','USER_LOGIN','user','1',NULL,'127.0.0.1','2026-11-28 21:25:44'),(5,2,'admin','USER_LOGIN','user','2',NULL,'127.0.0.1','2026-11-28 21:25:44'),(6,3,'farmer','USER_LOGIN','user','3',NULL,'127.0.0.1','2026-11-28 21:25:44'),(7,1,'super_admin','SYSTEM_SETTINGS_UPDATED','system_settings',NULL,'{\"keys\":[\"platform_commission_percent\"]}','127.0.0.1','2026-11-28 21:25:44'),(8,5,'customer','USER_LOGIN','user','5',NULL,'127.0.0.1','2026-11-28 21:27:02'),(9,3,'farmer','USER_LOGIN','user','3',NULL,'127.0.0.1','2026-11-28 21:27:02'),(10,2,'admin','USER_LOGIN','user','2',NULL,'127.0.0.1','2026-11-28 21:27:02'),(11,1,'super_admin','USER_LOGIN','user','1',NULL,'127.0.0.1','2026-11-28 21:27:02'),(12,1,'super_admin','SYSTEM_SETTINGS_UPDATED','system_settings',NULL,'{\"keys\":[\"platform_commission_percent\"]}','127.0.0.1','2026-11-28 21:27:02'),(13,2,'admin','USER_LOGIN','user','2',NULL,'::1','2026-11-28 21:28:18'),(14,2,'admin','USER_LOGOUT','user','2',NULL,'::1','2026-11-28 21:29:01'),(15,1,'super_admin','USER_LOGIN','user','1',NULL,'::1','2026-11-28 21:29:06'),(16,1,'super_admin','USER_LOGOUT','user','1',NULL,'::1','2026-11-28 21:29:23'),(17,5,'customer','USER_LOGIN','user','5',NULL,'::1','2026-11-28 21:29:26');
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `crop_growth_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `crop_growth_logs` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `cycle_id` int(10) unsigned NOT NULL,
  `task_id` int(10) unsigned DEFAULT NULL,
  `stage_order` tinyint(3) unsigned NOT NULL DEFAULT 1,
  `stage_name` varchar(100) NOT NULL,
  `observation_type` enum('verified_activity','farmer_observation','weather_estimate','issue_report') NOT NULL DEFAULT 'verified_activity',
  `title` varchar(180) NOT NULL,
  `summary` text DEFAULT NULL,
  `media_url` varchar(500) DEFAULT NULL,
  `recorded_by` int(10) unsigned DEFAULT NULL,
  `recorded_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_growth_cycle` (`cycle_id`),
  KEY `fk_growth_task` (`task_id`),
  KEY `fk_growth_recorder` (`recorded_by`),
  CONSTRAINT `fk_growth_cycle` FOREIGN KEY (`cycle_id`) REFERENCES `farming_cycles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_growth_recorder` FOREIGN KEY (`recorded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_growth_task` FOREIGN KEY (`task_id`) REFERENCES `farming_tasks` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `crop_growth_logs` WRITE;
/*!40000 ALTER TABLE `crop_growth_logs` DISABLE KEYS */;
INSERT INTO `crop_growth_logs` VALUES (1,1,1,1,'Land Preparation','verified_activity','Prepare raised soil beds & apply vermicompost','Verified by Farm Admin: Prepare raised soil beds & apply vermicompost completed by Abdul Karim on Plot SAV-A1.','https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80',2,'2026-11-28 21:08:43'),(2,1,2,2,'Seed Planting','verified_activity','Transplant BARI Tomato-14 seedlings','Verified by Farm Admin: Transplant BARI Tomato-14 seedlings completed by Abdul Karim on Plot SAV-A1.','https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80',2,'2026-11-28 21:08:43'),(3,1,3,3,'Germination','verified_activity','Check root establishment & drip moisture','Verified by Farm Admin: Check root establishment & drip moisture completed by Abdul Karim on Plot SAV-A1.','https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80',2,'2026-11-28 21:08:43'),(4,1,4,4,'Seedling','verified_activity','Install bamboo trellis stakes & tie stems','Verified by Farm Admin: Install bamboo trellis stakes & tie stems completed by Abdul Karim on Plot SAV-A1.','https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80',2,'2026-11-28 21:08:43'),(5,1,5,5,'Vegetative Growth','verified_activity','Apply organic NPK & calcium foliar boost','Verified by Farm Admin: Apply organic NPK & calcium foliar boost completed by Abdul Karim on Plot SAV-A1.','https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80',2,'2026-11-28 21:08:43'),(6,1,6,6,'Flowering','verified_activity','Inspect flowering clusters & pollination','Verified by Farm Admin: Inspect flowering clusters & pollination completed by Abdul Karim on Plot SAV-A1.','https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80',2,'2026-11-28 21:08:43');
/*!40000 ALTER TABLE `crop_growth_logs` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `crop_stages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `crop_stages` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `crop_id` int(10) unsigned NOT NULL,
  `stage_order` tinyint(3) unsigned NOT NULL,
  `name` varchar(100) NOT NULL,
  `code` varchar(60) NOT NULL,
  `day_start` int(10) unsigned NOT NULL DEFAULT 0,
  `day_end` int(10) unsigned NOT NULL DEFAULT 10,
  `description` text DEFAULT NULL,
  `visual_key` varchar(60) NOT NULL DEFAULT 'sprout',
  `care_tips` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_crop_stage_order` (`crop_id`,`stage_order`),
  CONSTRAINT `fk_stages_crop` FOREIGN KEY (`crop_id`) REFERENCES `crops` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=109 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `crop_stages` WRITE;
/*!40000 ALTER TABLE `crop_stages` DISABLE KEYS */;
INSERT INTO `crop_stages` VALUES (1,1,1,'Land Preparation','land_preparation',0,5,'Ploughing, bed raising, and organic compost enrichment.','soil_prep','Ensure drainage channels are clear before seeding.'),(2,1,2,'Seed Planting','planting',6,9,'Sowing certified seeds or transplanting nursery seedlings.','seeded','Maintain optimal row spacing and light mulching.'),(3,1,3,'Germination','germination',10,17,'Initial sprouting and root establishment.','sprout','Keep topsoil consistently moist without waterlogging.'),(4,1,4,'Seedling','seedling',18,26,'Young shoots developing true leaves.','seedling','Apply light organic starter nutrition and inspect for pests.'),(5,1,5,'Vegetative Growth','growing',27,42,'Rapid stem, canopy, and root development.','vegetative','Balanced NPK nutrition and weed removal.'),(6,1,6,'Flowering','flowering',43,53,'Blossom emergence and pollination phase.','flowering','Avoid overhead watering during peak bloom.'),(7,1,7,'Fruiting','fruiting',54,68,'Fruit setting, sizing, and nutrient accumulation.','fruiting','Support heavy branches and monitor potassium levels.'),(8,1,8,'Harvest Ready','harvest_ready',69,77,'Crops reach peak maturity, color, and brix level.','harvest_ready','Harvest during cool morning hours for maximum shelf life.'),(9,1,9,'Harvest Completed','completed',78,85,'Full yield weighed, graded, and logged into inventory.','harvested','Prepare plot for cover cropping or next seasonal rotation.'),(10,2,1,'Land Preparation','land_preparation',0,5,'Ploughing, bed raising, and organic compost enrichment.','soil_prep','Ensure drainage channels are clear before seeding.'),(11,2,2,'Seed Planting','planting',6,10,'Sowing certified seeds or transplanting nursery seedlings.','seeded','Maintain optimal row spacing and light mulching.'),(12,2,3,'Germination','germination',11,18,'Initial sprouting and root establishment.','sprout','Keep topsoil consistently moist without waterlogging.'),(13,2,4,'Seedling','seedling',19,28,'Young shoots developing true leaves.','seedling','Apply light organic starter nutrition and inspect for pests.'),(14,2,5,'Vegetative Growth','growing',29,44,'Rapid stem, canopy, and root development.','vegetative','Balanced NPK nutrition and weed removal.'),(15,2,6,'Flowering','flowering',45,56,'Blossom emergence and pollination phase.','flowering','Avoid overhead watering during peak bloom.'),(16,2,7,'Fruiting','fruiting',57,72,'Fruit setting, sizing, and nutrient accumulation.','fruiting','Support heavy branches and monitor potassium levels.'),(17,2,8,'Harvest Ready','harvest_ready',73,82,'Crops reach peak maturity, color, and brix level.','harvest_ready','Harvest during cool morning hours for maximum shelf life.'),(18,2,9,'Harvest Completed','completed',83,90,'Full yield weighed, graded, and logged into inventory.','harvested','Prepare plot for cover cropping or next seasonal rotation.'),(19,3,1,'Land Preparation','land_preparation',0,3,'Ploughing, bed raising, and organic compost enrichment.','soil_prep','Ensure drainage channels are clear before seeding.'),(20,3,2,'Seed Planting','planting',4,6,'Sowing certified seeds or transplanting nursery seedlings.','seeded','Maintain optimal row spacing and light mulching.'),(21,3,3,'Germination','germination',7,12,'Initial sprouting and root establishment.','sprout','Keep topsoil consistently moist without waterlogging.'),(22,3,4,'Seedling','seedling',12,18,'Young shoots developing true leaves.','seedling','Apply light organic starter nutrition and inspect for pests.'),(23,3,5,'Vegetative Growth','growing',19,28,'Rapid stem, canopy, and root development.','vegetative','Balanced NPK nutrition and weed removal.'),(24,3,6,'Flowering','flowering',29,36,'Blossom emergence and pollination phase.','flowering','Avoid overhead watering during peak bloom.'),(25,3,7,'Fruiting','fruiting',37,46,'Fruit setting, sizing, and nutrient accumulation.','fruiting','Support heavy branches and monitor potassium levels.'),(26,3,8,'Harvest Ready','harvest_ready',47,53,'Crops reach peak maturity, color, and brix level.','harvest_ready','Harvest during cool morning hours for maximum shelf life.'),(27,3,9,'Harvest Completed','completed',53,58,'Full yield weighed, graded, and logged into inventory.','harvested','Prepare plot for cover cropping or next seasonal rotation.'),(28,4,1,'Land Preparation','land_preparation',0,5,'Ploughing, bed raising, and organic compost enrichment.','soil_prep','Ensure drainage channels are clear before seeding.'),(29,4,2,'Seed Planting','planting',6,11,'Sowing certified seeds or transplanting nursery seedlings.','seeded','Maintain optimal row spacing and light mulching.'),(30,4,3,'Germination','germination',12,19,'Initial sprouting and root establishment.','sprout','Keep topsoil consistently moist without waterlogging.'),(31,4,4,'Seedling','seedling',20,30,'Young shoots developing true leaves.','seedling','Apply light organic starter nutrition and inspect for pests.'),(32,4,5,'Vegetative Growth','growing',31,46,'Rapid stem, canopy, and root development.','vegetative','Balanced NPK nutrition and weed removal.'),(33,4,6,'Flowering','flowering',48,59,'Blossom emergence and pollination phase.','flowering','Avoid overhead watering during peak bloom.'),(34,4,7,'Fruiting','fruiting',60,76,'Fruit setting, sizing, and nutrient accumulation.','fruiting','Support heavy branches and monitor potassium levels.'),(35,4,8,'Harvest Ready','harvest_ready',77,87,'Crops reach peak maturity, color, and brix level.','harvest_ready','Harvest during cool morning hours for maximum shelf life.'),(36,4,9,'Harvest Completed','completed',88,95,'Full yield weighed, graded, and logged into inventory.','harvested','Prepare plot for cover cropping or next seasonal rotation.'),(37,5,1,'Land Preparation','land_preparation',0,5,'Ploughing, bed raising, and organic compost enrichment.','soil_prep','Ensure drainage channels are clear before seeding.'),(38,5,2,'Seed Planting','planting',6,10,'Sowing certified seeds or transplanting nursery seedlings.','seeded','Maintain optimal row spacing and light mulching.'),(39,5,3,'Germination','germination',11,18,'Initial sprouting and root establishment.','sprout','Keep topsoil consistently moist without waterlogging.'),(40,5,4,'Seedling','seedling',19,28,'Young shoots developing true leaves.','seedling','Apply light organic starter nutrition and inspect for pests.'),(41,5,5,'Vegetative Growth','growing',29,44,'Rapid stem, canopy, and root development.','vegetative','Balanced NPK nutrition and weed removal.'),(42,5,6,'Flowering','flowering',45,56,'Blossom emergence and pollination phase.','flowering','Avoid overhead watering during peak bloom.'),(43,5,7,'Fruiting','fruiting',57,72,'Fruit setting, sizing, and nutrient accumulation.','fruiting','Support heavy branches and monitor potassium levels.'),(44,5,8,'Harvest Ready','harvest_ready',73,82,'Crops reach peak maturity, color, and brix level.','harvest_ready','Harvest during cool morning hours for maximum shelf life.'),(45,5,9,'Harvest Completed','completed',83,90,'Full yield weighed, graded, and logged into inventory.','harvested','Prepare plot for cover cropping or next seasonal rotation.'),(46,6,1,'Land Preparation','land_preparation',0,2,'Ploughing, bed raising, and organic compost enrichment.','soil_prep','Ensure drainage channels are clear before seeding.'),(47,6,2,'Seed Planting','planting',3,5,'Sowing certified seeds or transplanting nursery seedlings.','seeded','Maintain optimal row spacing and light mulching.'),(48,6,3,'Germination','germination',5,8,'Initial sprouting and root establishment.','sprout','Keep topsoil consistently moist without waterlogging.'),(49,6,4,'Seedling','seedling',9,13,'Young shoots developing true leaves.','seedling','Apply light organic starter nutrition and inspect for pests.'),(50,6,5,'Vegetative Growth','growing',14,21,'Rapid stem, canopy, and root development.','vegetative','Balanced NPK nutrition and weed removal.'),(51,6,6,'Flowering','flowering',21,26,'Blossom emergence and pollination phase.','flowering','Avoid overhead watering during peak bloom.'),(52,6,7,'Fruiting','fruiting',27,34,'Fruit setting, sizing, and nutrient accumulation.','fruiting','Support heavy branches and monitor potassium levels.'),(53,6,8,'Harvest Ready','harvest_ready',34,38,'Crops reach peak maturity, color, and brix level.','harvest_ready','Harvest during cool morning hours for maximum shelf life.'),(54,6,9,'Harvest Completed','completed',39,42,'Full yield weighed, graded, and logged into inventory.','harvested','Prepare plot for cover cropping or next seasonal rotation.'),(55,7,1,'Land Preparation','land_preparation',0,4,'Ploughing, bed raising, and organic compost enrichment.','soil_prep','Ensure drainage channels are clear before seeding.'),(56,7,2,'Seed Planting','planting',5,9,'Sowing certified seeds or transplanting nursery seedlings.','seeded','Maintain optimal row spacing and light mulching.'),(57,7,3,'Germination','germination',10,16,'Initial sprouting and root establishment.','sprout','Keep topsoil consistently moist without waterlogging.'),(58,7,4,'Seedling','seedling',17,25,'Young shoots developing true leaves.','seedling','Apply light organic starter nutrition and inspect for pests.'),(59,7,5,'Vegetative Growth','growing',26,39,'Rapid stem, canopy, and root development.','vegetative','Balanced NPK nutrition and weed removal.'),(60,7,6,'Flowering','flowering',40,50,'Blossom emergence and pollination phase.','flowering','Avoid overhead watering during peak bloom.'),(61,7,7,'Fruiting','fruiting',51,64,'Fruit setting, sizing, and nutrient accumulation.','fruiting','Support heavy branches and monitor potassium levels.'),(62,7,8,'Harvest Ready','harvest_ready',65,73,'Crops reach peak maturity, color, and brix level.','harvest_ready','Harvest during cool morning hours for maximum shelf life.'),(63,7,9,'Harvest Completed','completed',74,80,'Full yield weighed, graded, and logged into inventory.','harvested','Prepare plot for cover cropping or next seasonal rotation.'),(64,8,1,'Land Preparation','land_preparation',0,5,'Ploughing, bed raising, and organic compost enrichment.','soil_prep','Ensure drainage channels are clear before seeding.'),(65,8,2,'Seed Planting','planting',6,9,'Sowing certified seeds or transplanting nursery seedlings.','seeded','Maintain optimal row spacing and light mulching.'),(66,8,3,'Germination','germination',10,17,'Initial sprouting and root establishment.','sprout','Keep topsoil consistently moist without waterlogging.'),(67,8,4,'Seedling','seedling',18,26,'Young shoots developing true leaves.','seedling','Apply light organic starter nutrition and inspect for pests.'),(68,8,5,'Vegetative Growth','growing',27,42,'Rapid stem, canopy, and root development.','vegetative','Balanced NPK nutrition and weed removal.'),(69,8,6,'Flowering','flowering',43,53,'Blossom emergence and pollination phase.','flowering','Avoid overhead watering during peak bloom.'),(70,8,7,'Fruiting','fruiting',54,68,'Fruit setting, sizing, and nutrient accumulation.','fruiting','Support heavy branches and monitor potassium levels.'),(71,8,8,'Harvest Ready','harvest_ready',69,77,'Crops reach peak maturity, color, and brix level.','harvest_ready','Harvest during cool morning hours for maximum shelf life.'),(72,8,9,'Harvest Completed','completed',78,85,'Full yield weighed, graded, and logged into inventory.','harvested','Prepare plot for cover cropping or next seasonal rotation.'),(73,9,1,'Land Preparation','land_preparation',0,4,'Ploughing, bed raising, and organic compost enrichment.','soil_prep','Ensure drainage channels are clear before seeding.'),(74,9,2,'Seed Planting','planting',5,9,'Sowing certified seeds or transplanting nursery seedlings.','seeded','Maintain optimal row spacing and light mulching.'),(75,9,3,'Germination','germination',10,16,'Initial sprouting and root establishment.','sprout','Keep topsoil consistently moist without waterlogging.'),(76,9,4,'Seedling','seedling',17,25,'Young shoots developing true leaves.','seedling','Apply light organic starter nutrition and inspect for pests.'),(77,9,5,'Vegetative Growth','growing',26,39,'Rapid stem, canopy, and root development.','vegetative','Balanced NPK nutrition and weed removal.'),(78,9,6,'Flowering','flowering',40,50,'Blossom emergence and pollination phase.','flowering','Avoid overhead watering during peak bloom.'),(79,9,7,'Fruiting','fruiting',51,64,'Fruit setting, sizing, and nutrient accumulation.','fruiting','Support heavy branches and monitor potassium levels.'),(80,9,8,'Harvest Ready','harvest_ready',65,73,'Crops reach peak maturity, color, and brix level.','harvest_ready','Harvest during cool morning hours for maximum shelf life.'),(81,9,9,'Harvest Completed','completed',74,80,'Full yield weighed, graded, and logged into inventory.','harvested','Prepare plot for cover cropping or next seasonal rotation.'),(82,10,1,'Land Preparation','land_preparation',0,3,'Ploughing, bed raising, and organic compost enrichment.','soil_prep','Ensure drainage channels are clear before seeding.'),(83,10,2,'Seed Planting','planting',3,5,'Sowing certified seeds or transplanting nursery seedlings.','seeded','Maintain optimal row spacing and light mulching.'),(84,10,3,'Germination','germination',6,10,'Initial sprouting and root establishment.','sprout','Keep topsoil consistently moist without waterlogging.'),(85,10,4,'Seedling','seedling',10,15,'Young shoots developing true leaves.','seedling','Apply light organic starter nutrition and inspect for pests.'),(86,10,5,'Vegetative Growth','growing',15,23,'Rapid stem, canopy, and root development.','vegetative','Balanced NPK nutrition and weed removal.'),(87,10,6,'Flowering','flowering',24,30,'Blossom emergence and pollination phase.','flowering','Avoid overhead watering during peak bloom.'),(88,10,7,'Fruiting','fruiting',30,38,'Fruit setting, sizing, and nutrient accumulation.','fruiting','Support heavy branches and monitor potassium levels.'),(89,10,8,'Harvest Ready','harvest_ready',39,44,'Crops reach peak maturity, color, and brix level.','harvest_ready','Harvest during cool morning hours for maximum shelf life.'),(90,10,9,'Harvest Completed','completed',44,48,'Full yield weighed, graded, and logged into inventory.','harvested','Prepare plot for cover cropping or next seasonal rotation.'),(91,11,1,'Land Preparation','land_preparation',0,6,'Ploughing, bed raising, and organic compost enrichment.','soil_prep','Ensure drainage channels are clear before seeding.'),(92,11,2,'Seed Planting','planting',7,12,'Sowing certified seeds or transplanting nursery seedlings.','seeded','Maintain optimal row spacing and light mulching.'),(93,11,3,'Germination','germination',13,21,'Initial sprouting and root establishment.','sprout','Keep topsoil consistently moist without waterlogging.'),(94,11,4,'Seedling','seedling',22,33,'Young shoots developing true leaves.','seedling','Apply light organic starter nutrition and inspect for pests.'),(95,11,5,'Vegetative Growth','growing',34,51,'Rapid stem, canopy, and root development.','vegetative','Balanced NPK nutrition and weed removal.'),(96,11,6,'Flowering','flowering',53,65,'Blossom emergence and pollination phase.','flowering','Avoid overhead watering during peak bloom.'),(97,11,7,'Fruiting','fruiting',67,84,'Fruit setting, sizing, and nutrient accumulation.','fruiting','Support heavy branches and monitor potassium levels.'),(98,11,8,'Harvest Ready','harvest_ready',85,96,'Crops reach peak maturity, color, and brix level.','harvest_ready','Harvest during cool morning hours for maximum shelf life.'),(99,11,9,'Harvest Completed','completed',97,105,'Full yield weighed, graded, and logged into inventory.','harvested','Prepare plot for cover cropping or next seasonal rotation.'),(100,12,1,'Land Preparation','land_preparation',0,7,'Ploughing, bed raising, and organic compost enrichment.','soil_prep','Ensure drainage channels are clear before seeding.'),(101,12,2,'Seed Planting','planting',8,13,'Sowing certified seeds or transplanting nursery seedlings.','seeded','Maintain optimal row spacing and light mulching.'),(102,12,3,'Germination','germination',15,24,'Initial sprouting and root establishment.','sprout','Keep topsoil consistently moist without waterlogging.'),(103,12,4,'Seedling','seedling',25,37,'Young shoots developing true leaves.','seedling','Apply light organic starter nutrition and inspect for pests.'),(104,12,5,'Vegetative Growth','growing',39,59,'Rapid stem, canopy, and root development.','vegetative','Balanced NPK nutrition and weed removal.'),(105,12,6,'Flowering','flowering',60,75,'Blossom emergence and pollination phase.','flowering','Avoid overhead watering during peak bloom.'),(106,12,7,'Fruiting','fruiting',76,96,'Fruit setting, sizing, and nutrient accumulation.','fruiting','Support heavy branches and monitor potassium levels.'),(107,12,8,'Harvest Ready','harvest_ready',97,109,'Crops reach peak maturity, color, and brix level.','harvest_ready','Harvest during cool morning hours for maximum shelf life.'),(108,12,9,'Harvest Completed','completed',111,120,'Full yield weighed, graded, and logged into inventory.','harvested','Prepare plot for cover cropping or next seasonal rotation.');
/*!40000 ALTER TABLE `crop_stages` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `crop_varieties`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `crop_varieties` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `crop_id` int(10) unsigned NOT NULL,
  `name` varchar(120) NOT NULL,
  `growing_days` int(10) unsigned NOT NULL DEFAULT 60,
  `yield_multiplier` decimal(5,2) NOT NULL DEFAULT 1.00,
  `season_notes` varchar(200) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_varieties_crop` (`crop_id`),
  CONSTRAINT `fk_varieties_crop` FOREIGN KEY (`crop_id`) REFERENCES `crops` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `crop_varieties` WRITE;
/*!40000 ALTER TABLE `crop_varieties` DISABLE KEYS */;
INSERT INTO `crop_varieties` VALUES (1,1,'BARI Tomato-14',85,1.10,'Winter peak yield','BARI Tomato-14 — Winter peak yield','2026-11-28 21:08:43'),(2,1,'Mintoo Super Hybrid',78,1.20,'All-season heat tolerant','Mintoo Super Hybrid — All-season heat tolerant','2026-11-28 21:08:43'),(3,2,'Diamant (BARI Alu-7)',90,1.15,'Rabi standard','Diamant (BARI Alu-7) — Rabi standard','2026-11-28 21:08:43'),(4,2,'Cardinal Red',88,1.05,'Export skin quality','Cardinal Red — Export skin quality','2026-11-28 21:08:43'),(5,3,'Shila Green Hybrid',55,1.15,'Fast summer crop','Shila Green Hybrid — Fast summer crop','2026-11-28 21:08:43'),(6,3,'BARI Shosha-1',60,1.00,'Disease resilient','BARI Shosha-1 — Disease resilient','2026-11-28 21:08:43'),(7,4,'BARI Begun-8',95,1.10,'Long fruiting window','BARI Begun-8 — Long fruiting window','2026-11-28 21:08:43'),(8,4,'Islampuri Purple',90,1.00,'Premium local favorite','Islampuri Purple — Premium local favorite','2026-11-28 21:08:43'),(9,5,'Bogura Jhalkathi',90,1.05,'High pungency','Bogura Jhalkathi — High pungency','2026-11-28 21:08:43'),(10,5,'BARI Morich-2',85,1.15,'Year-round pickings','BARI Morich-2 — Year-round pickings','2026-11-28 21:08:43'),(11,6,'Kopi Palong',42,1.10,'Broad tender leaves','Kopi Palong — Broad tender leaves','2026-11-28 21:08:43'),(12,6,'BARI Palong-1',45,1.05,'High iron density','BARI Palong-1 — High iron density','2026-11-28 21:08:43'),(13,7,'Snow Crown Hybrid',75,1.15,'Early winter','Snow Crown Hybrid — Early winter','2026-11-28 21:08:43'),(14,7,'BARI Fulkopi-1',85,1.00,'Dense heavy curds','BARI Fulkopi-1 — Dense heavy curds','2026-11-28 21:08:43'),(15,8,'Atlas-70',82,1.20,'Commercial heavy head','Atlas-70 — Commercial heavy head','2026-11-28 21:08:43'),(16,8,'Green Express',75,1.05,'Fast early winter','Green Express — Fast early winter','2026-11-28 21:08:43'),(17,9,'New Kuroda',80,1.15,'Sweet crisp core','New Kuroda — Sweet crisp core','2026-11-28 21:08:43'),(18,9,'Nantes Scarlet',75,1.00,'Cylindrical uniform root','Nantes Scarlet — Cylindrical uniform root','2026-11-28 21:08:43'),(19,10,'Tasaki San',48,1.15,'Long tender white root','Tasaki San — Long tender white root','2026-11-28 21:08:43'),(20,10,'BARI Mula-1',52,1.05,'High tonnage','BARI Mula-1 — High tonnage','2026-11-28 21:08:43'),(21,11,'BARI Mistikumra-2',105,1.15,'Deep orange flesh','BARI Mistikumra-2 — Deep orange flesh','2026-11-28 21:08:43'),(22,11,'Sweety Hybrid',95,1.10,'Compact high-sugar fruit','Sweety Hybrid — Compact high-sugar fruit','2026-11-28 21:08:43'),(23,12,'BRRI Dhan-28',120,1.15,'Boro staple premium','BRRI Dhan-28 — Boro staple premium','2026-11-28 21:08:43'),(24,12,'Aromatic Chinigura',130,0.90,'High-value fragrant rice','Aromatic Chinigura — High-value fragrant rice','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `crop_varieties` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `crops`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `crops` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `slug` varchar(130) NOT NULL,
  `category` varchar(80) NOT NULL,
  `image_url` varchar(500) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `suitable_seasons` varchar(160) DEFAULT NULL,
  `soil_requirements` varchar(200) DEFAULT NULL,
  `required_area_sqft` int(10) unsigned NOT NULL DEFAULT 100,
  `seed_requirements` varchar(160) DEFAULT NULL,
  `estimated_growing_days` int(10) unsigned NOT NULL DEFAULT 60,
  `estimated_harvest_days` int(10) unsigned NOT NULL DEFAULT 14,
  `water_requirements` varchar(160) DEFAULT NULL,
  `fertilizer_requirements` varchar(200) DEFAULT NULL,
  `expected_yield_min_kg` decimal(10,2) NOT NULL DEFAULT 10.00,
  `expected_yield_max_kg` decimal(10,2) NOT NULL DEFAULT 25.00,
  `estimated_cultivation_cost_bdt` decimal(12,2) NOT NULL DEFAULT 1500.00,
  `estimated_market_price_bdt` decimal(10,2) NOT NULL DEFAULT 60.00,
  `buyback_price_bdt` decimal(10,2) NOT NULL DEFAULT 48.00,
  `buyback_max_kg` decimal(10,2) NOT NULL DEFAULT 500.00,
  `buyback_quality_notes` varchar(255) DEFAULT NULL,
  `farming_instructions` text DEFAULT NULL,
  `disease_info_json` longtext DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`),
  KEY `idx_crops_category` (`category`),
  KEY `idx_crops_active` (`is_active`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `crops` WRITE;
/*!40000 ALTER TABLE `crops` DISABLE KEYS */;
INSERT INTO `crops` VALUES (1,'Tomato','tomato','Fruit Vegetable','https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80','High-yield BARI hybrid tomatoes grown on raised drip-irrigated beds with bamboo trellising.','Rabi (Oct–Mar), Early Kharif','Well-drained sandy loam, pH 6.0–6.8',100,'35g certified hybrid seedlings per 100 sqft',85,20,'Drip irrigation 2x daily during fruiting','Vermicompost + balanced NPK + Calcium foliar spray',38.00,55.00,2800.00,75.00,58.00,500.00,'Grade A+/A fresh produce free of rot; Grade B accepted at 85% buyback rate.','Raise beds 15cm high, transplant 25-day seedlings at 45cm spacing, stake at week 4.','[\"Early Blight\",\"Tomato Leaf Curl Virus\",\"Blossom End Rot\"]',1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(2,'Potato','potato','Root & Tuber','https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80','Premium Bogura Diamant & Cardinal potatoes cultivated in loose alluvial loam.','Rabi (Nov–Feb)','Friable alluvial sandy loam, pH 5.5–6.5',250,'12kg BADC Grade-A seed tubers per 250 sqft',90,10,'Furrow irrigation every 10–12 days','Cow dung compost + Urea + TSP + MoP + Gypsum',85.00,120.00,3900.00,45.00,36.00,500.00,'Grade A+/A fresh produce free of rot; Grade B accepted at 85% buyback rate.','Plant whole sprouted tubers 10cm deep, earth-up ridges at 30 and 45 days.','[\"Late Blight\",\"Bacterial Wilt\",\"Tuber Moth\"]',1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(3,'Cucumber','cucumber','Vine Vegetable','https://images.unsplash.com/photo-1449300079323-02e209d9d3a6?auto=format&fit=crop&w=800&q=80','Crisp, pesticide-safe trellis cucumbers with rapid 55-day harvest turnaround.','Kharif-1, Kharif-2, Late Rabi','Rich loamy soil with high organic matter',100,'15g hybrid seed pack per 100 sqft',58,18,'Frequent shallow watering every 2 days','Compost + Urea top-dress + Boron micronutrient',40.00,60.00,2200.00,60.00,46.00,500.00,'Grade A+/A fresh produce free of rot; Grade B accepted at 85% buyback rate.','Sow 2 seeds per pit along bamboo net trellis; prune lower suckers for airflow.','[\"Downy Mildew\",\"Fruit Fly\",\"Powdery Mildew\"]',1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(4,'Eggplant','eggplant','Fruit Vegetable','https://images.unsplash.com/photo-1615484477778-ca3b77940c25?auto=format&fit=crop&w=800&q=80','Glossy purple Islampuri & BARI Begun grown with pheromone-trap IPM protection.','Year-round (Peak Rabi & Summer)','Deep fertile clay loam, pH 6.0–7.0',100,'30 nursery seedlings per 100 sqft',95,30,'Moderate weekly drip irrigation','Organic compost + NPK split doses',45.00,68.00,2900.00,65.00,50.00,500.00,'Grade A+/A fresh produce free of rot; Grade B accepted at 85% buyback rate.','Install pheromone traps at flowering to control shoot and fruit borer naturally.','[\"Shoot & Fruit Borer\",\"Bacterial Wilt\",\"Little Leaf\"]',1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(5,'Chili','chili','Spice Crop','https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=800&q=80','Pungent green & red Bogura hybrid chilies with multiple pickings per cycle.','Rabi & Kharif','Well-drained loam with zero standing water',100,'40 seedlings per 100 sqft',90,35,'Light controlled irrigation; avoid excess moisture','Compost + Potash-rich fertilizer + Zinc',18.00,28.00,2600.00,150.00,120.00,500.00,'Grade A+/A fresh produce free of rot; Grade B accepted at 85% buyback rate.','Transplant healthy 30-day seedlings, mulch beds with straw to prevent thrips.','[\"Anthracnose\",\"Thrips & Mites\",\"Leaf Curl\"]',1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(6,'Spinach','spinach','Leafy Green','https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=800&q=80','Nutrient-dense organic Palong Shak harvested tender in just 42 days.','Rabi (Oct–Feb)','Nitrogen-rich fine loam',100,'60g soaked seeds per 100 sqft',42,10,'Gentle sprinkler misting every 2 days','Vermicompost + light nitrogen top dressing',24.00,36.00,1400.00,55.00,42.00,500.00,'Grade A+/A fresh produce free of rot; Grade B accepted at 85% buyback rate.','Soak seeds 12 hours before broadcasting; thin crowded patches at day 14.','[\"Leaf Spot\",\"Aphids\",\"Downy Mildew\"]',1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(7,'Cauliflower','cauliflower','Brassica','https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?auto=format&fit=crop&w=800&q=80','Snow-white compact curds grown with boron-balanced winter agronomy.','Rabi (Sep–Feb)','Fertile clay loam, pH 6.0–6.8',250,'75 seedlings per 250 sqft',80,12,'Consistent moisture during curd initiation','Compost + NPK + Boron + Molybdenum',55.00,78.00,3100.00,65.00,52.00,500.00,'Grade A+/A fresh produce free of rot; Grade B accepted at 85% buyback rate.','Blanch curds by tying outer leaves 7 days before harvest for bright white heads.','[\"Black Rot\",\"Diamondback Moth\",\"Curd Browning\"]',1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(8,'Cabbage','cabbage','Brassica','https://images.unsplash.com/photo-1594282486552-05b4d80fbb9f?auto=format&fit=crop&w=800&q=80','Crunchy, tight-headed Atlas-70 winter cabbages ideal for fresh market & buyback.','Rabi (Oct–Feb)','Moisture-retentive rich loam',250,'80 seedlings per 250 sqft',85,14,'Even watering weekly to prevent head splitting','Organic manure + NPK split dosing',80.00,115.00,3000.00,42.00,34.00,500.00,'Grade A+/A fresh produce free of rot; Grade B accepted at 85% buyback rate.','Transplant at 45x45cm; inspect underside of leaves weekly for caterpillars.','[\"Clubroot\",\"Black Rot\",\"Cabbage Looper\"]',1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(9,'Carrot','carrot','Root & Tuber','https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=800&q=80','Sweet, vibrant orange Kuroda carrots grown in deep stone-free raised sandy beds.','Rabi (Oct–Feb)','Deep loose sandy loam, zero clods',100,'25g pelleted seed per 100 sqft',80,12,'Fine uniform irrigation during germination','Well-rotted compost + Potash (avoid fresh manure)',32.00,48.00,2300.00,70.00,55.00,500.00,'Grade A+/A fresh produce free of rot; Grade B accepted at 85% buyback rate.','Till soil 30cm deep; thin seedlings to 5cm spacing at day 20 for straight roots.','[\"Alternaria Leaf Blight\",\"Root Knot Nematode\",\"Root Splitting\"]',1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(10,'Radish','radish','Root & Tuber','https://images.unsplash.com/photo-1589927986089-35812388d1f4?auto=format&fit=crop&w=800&q=80','Fast-growing Tasaki Mula white radishes harvested crisp in 48 days.','Rabi & Late Monsoon','Light well-aerated sandy loam',100,'40g seed per 100 sqft',48,8,'Consistent moisture every 3 days to avoid pithiness','Compost + balanced NPK',45.00,65.00,1600.00,38.00,28.00,500.00,'Grade A+/A fresh produce free of rot; Grade B accepted at 85% buyback rate.','Direct sow on 20cm ridges; harvest promptly at peak crispness.','[\"White Rust\",\"Flea Beetle\",\"Soft Rot\"]',1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(11,'Pumpkin','pumpkin','Vine Vegetable','https://images.unsplash.com/photo-1570586437263-ab629fccc818?auto=format&fit=crop&w=800&q=80','Sweet Mishti Kumra pumpkins with long post-harvest shelf life and strong buyback value.','Year-round (Best Rabi & Early Kharif)','Deep fertile loam with sunny exposure',500,'30g seed per 500 sqft',105,20,'Deep pit watering twice weekly','Pit compost + TSP + Potash',120.00,175.00,3400.00,45.00,35.00,500.00,'Grade A+/A fresh produce free of rot; Grade B accepted at 85% buyback rate.','Hand-pollinate early morning flowers if bee activity is low; place straw pads under fruits.','[\"Pumpkin Fruit Fly\",\"Mosaic Virus\",\"Powdery Mildew\"]',1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(12,'Rice','rice','Grain & Cereal','https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=800&q=80','Aromatic Chinigura & BRRI Dhan-28 paddy cultivated with alternate wetting & drying (AWD).','Boro (Nov–May) & Aman (Jul–Nov)','Fertile silt clay loam',1000,'1.5kg certified seedbed seedlings per 1000 sqft',120,10,'AWD controlled paddy irrigation','USG Urea + TSP + MoP + Zinc Sulfate',55.00,78.00,4800.00,95.00,78.00,500.00,'Grade A+/A fresh produce free of rot; Grade B accepted at 85% buyback rate.','Transplant 25-day seedlings in 20x15cm lines; drain water 15 days before harvesting.','[\"Rice Blast\",\"Brown Planthopper\",\"Sheath Blight\"]',1,'2026-11-28 21:08:43','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `crops` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `delivery_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `delivery_records` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `tracking_code` varchar(40) NOT NULL,
  `harvest_id` int(10) unsigned DEFAULT NULL,
  `order_id` int(10) unsigned DEFAULT NULL,
  `customer_id` int(10) unsigned NOT NULL,
  `delivery_type` enum('home_delivery','farm_pickup') NOT NULL DEFAULT 'home_delivery',
  `recipient_name` varchar(120) NOT NULL,
  `recipient_phone` varchar(30) DEFAULT NULL,
  `address` text NOT NULL,
  `scheduled_date` date DEFAULT NULL,
  `status` enum('requested','scheduled','packed','in_transit','ready_for_pickup','delivered','cancelled') NOT NULL DEFAULT 'requested',
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `tracking_code` (`tracking_code`),
  KEY `idx_deliveries_customer` (`customer_id`),
  KEY `idx_deliveries_status` (`status`),
  KEY `fk_del_harvest` (`harvest_id`),
  KEY `fk_del_order` (`order_id`),
  CONSTRAINT `fk_del_customer` FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_del_harvest` FOREIGN KEY (`harvest_id`) REFERENCES `harvests` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_del_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `delivery_records` WRITE;
/*!40000 ALTER TABLE `delivery_records` DISABLE KEYS */;
/*!40000 ALTER TABLE `delivery_records` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `farm_farmers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `farm_farmers` (
  `farm_id` int(10) unsigned NOT NULL,
  `farmer_id` int(10) unsigned NOT NULL,
  `assigned_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`farm_id`,`farmer_id`),
  KEY `fk_ff_farmer` (`farmer_id`),
  CONSTRAINT `fk_ff_farm` FOREIGN KEY (`farm_id`) REFERENCES `farms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ff_farmer` FOREIGN KEY (`farmer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `farm_farmers` WRITE;
/*!40000 ALTER TABLE `farm_farmers` DISABLE KEYS */;
INSERT INTO `farm_farmers` VALUES (1,3,'2026-11-28 21:08:43'),(2,4,'2026-11-28 21:08:43'),(3,3,'2026-11-28 21:08:43'),(4,4,'2026-11-28 21:08:43');
/*!40000 ALTER TABLE `farm_farmers` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `farm_plots`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `farm_plots` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `farm_id` int(10) unsigned NOT NULL,
  `plot_code` varchar(40) NOT NULL,
  `name` varchar(120) NOT NULL,
  `size_sqft` int(10) unsigned NOT NULL,
  `dimensions` varchar(60) DEFAULT NULL,
  `soil_type` varchar(100) DEFAULT NULL,
  `allocation_model` enum('dedicated','shared') NOT NULL DEFAULT 'dedicated',
  `rent_price_bdt` decimal(12,2) NOT NULL DEFAULT 0.00,
  `service_fee_bdt` decimal(12,2) NOT NULL DEFAULT 0.00,
  `availability_status` enum('available','reserved','occupied','maintenance') NOT NULL DEFAULT 'available',
  `current_customer_id` int(10) unsigned DEFAULT NULL,
  `images_json` longtext DEFAULT NULL,
  `contractual_terms` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `plot_code` (`plot_code`),
  KEY `idx_plots_farm` (`farm_id`),
  KEY `idx_plots_status` (`availability_status`),
  KEY `fk_plots_customer` (`current_customer_id`),
  CONSTRAINT `fk_plots_customer` FOREIGN KEY (`current_customer_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_plots_farm` FOREIGN KEY (`farm_id`) REFERENCES `farms` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `farm_plots` WRITE;
/*!40000 ALTER TABLE `farm_plots` DISABLE KEYS */;
INSERT INTO `farm_plots` VALUES (1,1,'SAV-A1','Savar Plot A1 (North Drip)',100,'10ft × 10ft','Sandy Loam','dedicated',1800.00,450.00,'occupied',5,'[\"https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80\"]','Dedicated Plot Lease: Customer holds exclusive crop ownership of all verified produce harvested from this demarcated plot for the cycle duration. Yields depend on natural weather and agricultural conditions and are not guaranteed.','2026-11-28 21:08:43','2026-11-28 21:08:43'),(2,1,'SAV-A2','Savar Plot A2 (Leafy Zone)',100,'10ft × 10ft','Fine Organic Loam','dedicated',1700.00,400.00,'occupied',5,'[\"https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80\"]','Dedicated Plot Lease: Customer holds exclusive crop ownership of all verified produce harvested from this demarcated plot for the cycle duration. Yields depend on natural weather and agricultural conditions and are not guaranteed.','2026-11-28 21:08:43','2026-11-28 21:08:43'),(3,1,'SAV-B1','Savar Plot B1 (Family Block)',250,'25ft × 10ft','Sandy Loam','dedicated',3800.00,850.00,'available',NULL,'[\"https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80\"]','Dedicated Plot Lease: Customer holds exclusive crop ownership of all verified produce harvested from this demarcated plot for the cycle duration. Yields depend on natural weather and agricultural conditions and are not guaranteed.','2026-11-28 21:08:43','2026-11-28 21:08:43'),(4,1,'SAV-C1','Savar Plot C1 (Shared Harvest)',500,'25ft × 20ft','Alluvial Loam','shared',5800.00,1200.00,'available',NULL,'[\"https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80\"]','Shared Crop Allocation: Customer holds a documented proportional share of verified produce from this managed farm block. Risks of weather or pest events are transparently disclosed.','2026-11-28 21:08:43','2026-11-28 21:08:43'),(5,2,'BOG-A1','Bogura Plot A1 (Tuber Ridge)',250,'25ft × 10ft','Silt Loam','dedicated',3200.00,750.00,'occupied',5,'[\"https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80\"]','Dedicated Plot Lease: Customer holds exclusive crop ownership of all verified produce harvested from this demarcated plot for the cycle duration. Yields depend on natural weather and agricultural conditions and are not guaranteed.','2026-11-28 21:08:43','2026-11-28 21:08:43'),(6,2,'BOG-B1','Bogura Plot B1 (Spice Row)',100,'10ft × 10ft','Well-Drained Loam','dedicated',1600.00,400.00,'occupied',6,'[\"https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80\"]','Dedicated Plot Lease: Customer holds exclusive crop ownership of all verified produce harvested from this demarcated plot for the cycle duration. Yields depend on natural weather and agricultural conditions and are not guaranteed.','2026-11-28 21:08:43','2026-11-28 21:08:43'),(7,2,'BOG-C1','Bogura Plot C1 (Commercial Half)',500,'25ft × 20ft','Silt Loam','dedicated',6000.00,1250.00,'available',NULL,'[\"https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80\"]','Dedicated Plot Lease: Customer holds exclusive crop ownership of all verified produce harvested from this demarcated plot for the cycle duration. Yields depend on natural weather and agricultural conditions and are not guaranteed.','2026-11-28 21:08:43','2026-11-28 21:08:43'),(8,2,'BOG-D1','Bogura Plot D1 (Estate Block)',1000,'50ft × 20ft','Deep Alluvial Loam','shared',9500.00,1800.00,'available',NULL,'[\"https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80\"]','Shared Crop Allocation: Customer holds a documented proportional share of verified produce from this managed farm block. Risks of weather or pest events are transparently disclosed.','2026-11-28 21:08:43','2026-11-28 21:08:43'),(9,3,'GAZ-A1','Gazipur Terrace A1 (Trellis)',100,'10ft × 10ft','Red-Brown Compost Loam','dedicated',1750.00,450.00,'available',NULL,'[\"https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80\"]','Dedicated Plot Lease: Customer holds exclusive crop ownership of all verified produce harvested from this demarcated plot for the cycle duration. Yields depend on natural weather and agricultural conditions and are not guaranteed.','2026-11-28 21:08:43','2026-11-28 21:08:43'),(10,3,'GAZ-B1','Gazipur Terrace B1 (Organic Bed)',250,'25ft × 10ft','Vermicompost Loam','dedicated',3600.00,800.00,'available',NULL,'[\"https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80\"]','Dedicated Plot Lease: Customer holds exclusive crop ownership of all verified produce harvested from this demarcated plot for the cycle duration. Yields depend on natural weather and agricultural conditions and are not guaranteed.','2026-11-28 21:08:43','2026-11-28 21:08:43'),(11,3,'GAZ-C1','Gazipur Terrace C1 (Vine Block)',500,'25ft × 20ft','Upland Loam','shared',5400.00,1100.00,'available',NULL,'[\"https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80\"]','Shared Crop Allocation: Customer holds a documented proportional share of verified produce from this managed farm block. Risks of weather or pest events are transparently disclosed.','2026-11-28 21:08:43','2026-11-28 21:08:43'),(12,4,'JAS-A1','Jashore Plot A1 (Fresh Bed)',250,'25ft × 10ft','Gangetic Loam','dedicated',3100.00,700.00,'available',NULL,'[\"https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80\"]','Dedicated Plot Lease: Customer holds exclusive crop ownership of all verified produce harvested from this demarcated plot for the cycle duration. Yields depend on natural weather and agricultural conditions and are not guaranteed.','2026-11-28 21:08:43','2026-11-28 21:08:43'),(13,4,'JAS-B1','Jashore Plot B1 (Pumpkin Patch)',500,'25ft × 20ft','Deep Loam','dedicated',5600.00,1150.00,'available',NULL,'[\"https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80\"]','Dedicated Plot Lease: Customer holds exclusive crop ownership of all verified produce harvested from this demarcated plot for the cycle duration. Yields depend on natural weather and agricultural conditions and are not guaranteed.','2026-11-28 21:08:43','2026-11-28 21:08:43'),(14,4,'JAS-R1','Jashore Paddy Block R1',1000,'50ft × 20ft','Silt Clay Loam','dedicated',8800.00,1600.00,'available',NULL,'[\"https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80\"]','Dedicated Plot Lease: Customer holds exclusive crop ownership of all verified produce harvested from this demarcated plot for the cycle duration. Yields depend on natural weather and agricultural conditions and are not guaranteed.','2026-11-28 21:08:43','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `farm_plots` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `farming_cycles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `farming_cycles` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `cycle_code` varchar(40) NOT NULL,
  `booking_id` int(10) unsigned DEFAULT NULL,
  `customer_id` int(10) unsigned NOT NULL,
  `farm_id` int(10) unsigned NOT NULL,
  `plot_id` int(10) unsigned NOT NULL,
  `crop_id` int(10) unsigned NOT NULL,
  `variety_id` int(10) unsigned DEFAULT NULL,
  `assigned_farmer_id` int(10) unsigned DEFAULT NULL,
  `planting_date` date DEFAULT NULL,
  `estimated_harvest_date` date DEFAULT NULL,
  `actual_harvest_date` date DEFAULT NULL,
  `status` enum('pending','approved','land_preparation','planting','growing','flowering','fruiting','harvest_ready','harvesting','completed','failed','cancelled') NOT NULL DEFAULT 'pending',
  `current_stage_order` tinyint(3) unsigned NOT NULL DEFAULT 0,
  `current_stage_name` varchar(100) NOT NULL DEFAULT 'Awaiting Approval',
  `progress_percent` tinyint(3) unsigned NOT NULL DEFAULT 0,
  `expected_yield_kg` decimal(10,2) NOT NULL DEFAULT 0.00,
  `actual_yield_kg` decimal(10,2) DEFAULT NULL,
  `cultivation_cost_bdt` decimal(12,2) NOT NULL DEFAULT 0.00,
  `health_status` enum('healthy','watch','at_risk','damaged') NOT NULL DEFAULT 'healthy',
  `risk_disclosure_accepted` tinyint(1) NOT NULL DEFAULT 1,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `cycle_code` (`cycle_code`),
  KEY `idx_cycles_customer` (`customer_id`),
  KEY `idx_cycles_farmer` (`assigned_farmer_id`),
  KEY `idx_cycles_plot_status` (`plot_id`,`status`),
  KEY `idx_cycles_status` (`status`),
  KEY `fk_cycles_booking` (`booking_id`),
  KEY `fk_cycles_farm` (`farm_id`),
  KEY `fk_cycles_crop` (`crop_id`),
  KEY `fk_cycles_variety` (`variety_id`),
  CONSTRAINT `fk_cycles_booking` FOREIGN KEY (`booking_id`) REFERENCES `plot_bookings` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_cycles_crop` FOREIGN KEY (`crop_id`) REFERENCES `crops` (`id`),
  CONSTRAINT `fk_cycles_customer` FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_cycles_farm` FOREIGN KEY (`farm_id`) REFERENCES `farms` (`id`),
  CONSTRAINT `fk_cycles_farmer` FOREIGN KEY (`assigned_farmer_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_cycles_plot` FOREIGN KEY (`plot_id`) REFERENCES `farm_plots` (`id`),
  CONSTRAINT `fk_cycles_variety` FOREIGN KEY (`variety_id`) REFERENCES `crop_varieties` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `farming_cycles` WRITE;
/*!40000 ALTER TABLE `farming_cycles` DISABLE KEYS */;
INSERT INTO `farming_cycles` VALUES (1,'CYC-2026-001',1,5,1,1,1,1,3,'2026-09-30','2026-12-24',NULL,'fruiting',7,'Fruiting',78,48.00,NULL,2800.00,'healthy',1,NULL,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(2,'CYC-2026-002',2,5,1,2,6,11,3,'2026-10-17','2026-11-28','2026-11-29','harvest_ready',8,'Harvest Ready',95,30.00,32.50,1400.00,'healthy',1,NULL,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(3,'CYC-2026-003',3,5,2,5,2,3,4,'2026-10-28','2027-01-26',NULL,'growing',5,'Vegetative Growth',55,102.00,NULL,3900.00,'healthy',1,NULL,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(4,'CYC-2026-004',4,6,2,6,5,9,4,'2026-11-17','2027-02-15',NULL,'planting',3,'Germination',33,24.00,NULL,2600.00,'healthy',1,NULL,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(5,'CYC-2026-005',NULL,6,3,9,3,5,3,'2026-09-20','2026-11-17','2026-11-19','completed',9,'Harvest Completed',100,50.00,54.00,2200.00,'healthy',1,NULL,'2026-11-28 21:08:43','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `farming_cycles` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `farming_expenses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `farming_expenses` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `cycle_id` int(10) unsigned DEFAULT NULL,
  `farm_id` int(10) unsigned NOT NULL,
  `category` varchar(80) NOT NULL,
  `description` varchar(255) NOT NULL,
  `amount_bdt` decimal(12,2) NOT NULL,
  `quantity` decimal(10,2) DEFAULT NULL,
  `unit` varchar(40) DEFAULT NULL,
  `incurred_date` date NOT NULL,
  `recorded_by` int(10) unsigned DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_expenses_cycle` (`cycle_id`),
  KEY `idx_expenses_farm` (`farm_id`),
  KEY `fk_expenses_recorder` (`recorded_by`),
  CONSTRAINT `fk_expenses_cycle` FOREIGN KEY (`cycle_id`) REFERENCES `farming_cycles` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_expenses_farm` FOREIGN KEY (`farm_id`) REFERENCES `farms` (`id`),
  CONSTRAINT `fk_expenses_recorder` FOREIGN KEY (`recorded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `farming_expenses` WRITE;
/*!40000 ALTER TABLE `farming_expenses` DISABLE KEYS */;
INSERT INTO `farming_expenses` VALUES (1,1,1,'Seeds & Seedlings','BARI Tomato-14 hybrid nursery trays',650.00,40.00,'seedlings','2026-11-14',2,'2026-11-28 21:08:43'),(2,1,1,'Fertilizer','Vermicompost & Calcium foliar mix',820.00,15.00,'kg','2026-11-14',2,'2026-11-28 21:08:43'),(3,1,1,'Labor & Support','Bamboo trellising and drip setup',1330.00,1.00,'lot','2026-11-14',2,'2026-11-28 21:08:43'),(4,3,2,'Seed Tubers','BADC Grade-A Diamant potato tubers',1800.00,12.00,'kg','2026-11-14',2,'2026-11-28 21:08:43'),(5,3,2,'Irrigation & Soil','Ridge forming & organic manure',1450.00,1.00,'lot','2026-11-14',2,'2026-11-28 21:08:43');
/*!40000 ALTER TABLE `farming_expenses` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `farming_tasks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `farming_tasks` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `cycle_id` int(10) unsigned NOT NULL,
  `farm_id` int(10) unsigned NOT NULL,
  `plot_id` int(10) unsigned NOT NULL,
  `assigned_farmer_id` int(10) unsigned DEFAULT NULL,
  `stage_order` tinyint(3) unsigned NOT NULL DEFAULT 1,
  `title` varchar(160) NOT NULL,
  `task_type` varchar(60) NOT NULL DEFAULT 'general',
  `instructions` text DEFAULT NULL,
  `scheduled_date` date NOT NULL,
  `completed_at` timestamp NULL DEFAULT NULL,
  `status` enum('pending','in_progress','needs_review','completed','rejected') NOT NULL DEFAULT 'pending',
  `verification_status` enum('unsubmitted','pending_review','approved','rejected') NOT NULL DEFAULT 'unsubmitted',
  `verified_by` int(10) unsigned DEFAULT NULL,
  `verified_at` timestamp NULL DEFAULT NULL,
  `rejection_reason` text DEFAULT NULL,
  `xp_reward` int(10) unsigned NOT NULL DEFAULT 50,
  `advances_stage` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_tasks_cycle` (`cycle_id`),
  KEY `idx_tasks_farmer_status` (`assigned_farmer_id`,`status`),
  KEY `idx_tasks_verification` (`verification_status`),
  KEY `fk_tasks_farm` (`farm_id`),
  KEY `fk_tasks_plot` (`plot_id`),
  KEY `fk_tasks_verifier` (`verified_by`),
  CONSTRAINT `fk_tasks_cycle` FOREIGN KEY (`cycle_id`) REFERENCES `farming_cycles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_tasks_farm` FOREIGN KEY (`farm_id`) REFERENCES `farms` (`id`),
  CONSTRAINT `fk_tasks_farmer` FOREIGN KEY (`assigned_farmer_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_tasks_plot` FOREIGN KEY (`plot_id`) REFERENCES `farm_plots` (`id`),
  CONSTRAINT `fk_tasks_verifier` FOREIGN KEY (`verified_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `farming_tasks` WRITE;
/*!40000 ALTER TABLE `farming_tasks` DISABLE KEYS */;
INSERT INTO `farming_tasks` VALUES (1,1,1,1,3,1,'Prepare raised soil beds & apply vermicompost','land_preparation','Follow Savar Green Valley SOP for Prepare raised soil beds & apply vermicompost. Upload clear daylight field photo with plot marker SAV-A1.','2026-09-28','2026-11-28 21:08:43','completed','approved',2,'2026-11-28 21:08:43',NULL,60,1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(2,1,1,1,3,2,'Transplant BARI Tomato-14 seedlings','planting','Follow Savar Green Valley SOP for Transplant BARI Tomato-14 seedlings. Upload clear daylight field photo with plot marker SAV-A1.','2026-09-30','2026-11-28 21:08:43','completed','approved',2,'2026-11-28 21:08:43',NULL,60,1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(3,1,1,1,3,3,'Check root establishment & drip moisture','watering','Follow Savar Green Valley SOP for Check root establishment & drip moisture. Upload clear daylight field photo with plot marker SAV-A1.','2026-10-10','2026-11-28 21:08:43','completed','approved',2,'2026-11-28 21:08:43',NULL,60,1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(4,1,1,1,3,4,'Install bamboo trellis stakes & tie stems','maintenance','Follow Savar Green Valley SOP for Install bamboo trellis stakes & tie stems. Upload clear daylight field photo with plot marker SAV-A1.','2026-10-22','2026-11-28 21:08:43','completed','approved',2,'2026-11-28 21:08:43',NULL,60,1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(5,1,1,1,3,5,'Apply organic NPK & calcium foliar boost','fertilizing','Follow Savar Green Valley SOP for Apply organic NPK & calcium foliar boost. Upload clear daylight field photo with plot marker SAV-A1.','2026-11-03','2026-11-28 21:08:43','completed','approved',2,'2026-11-28 21:08:43',NULL,60,1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(6,1,1,1,3,6,'Inspect flowering clusters & pollination','monitoring','Follow Savar Green Valley SOP for Inspect flowering clusters & pollination. Upload clear daylight field photo with plot marker SAV-A1.','2026-11-15','2026-11-28 21:08:43','completed','approved',2,'2026-11-28 21:08:43',NULL,60,1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(7,1,1,1,3,7,'Fruit cluster sizing & pest inspection','pest_control','Follow Savar Green Valley SOP for Fruit cluster sizing & pest inspection. Upload clear daylight field photo with plot marker SAV-A1.','2026-11-27','2026-11-28 21:08:43','needs_review','pending_review',NULL,NULL,NULL,60,1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(8,1,1,1,3,8,'Final maturity check before harvest','harvest_prep','Follow Savar Green Valley SOP for Final maturity check before harvest. Upload clear daylight field photo with plot marker SAV-A1.','2026-12-13',NULL,'pending','unsubmitted',NULL,NULL,NULL,60,1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(9,1,1,1,3,9,'Harvest ripe Grade-A tomatoes','harvest','Follow Savar Green Valley SOP for Harvest ripe Grade-A tomatoes. Upload clear daylight field photo with plot marker SAV-A1.','2026-12-24',NULL,'pending','unsubmitted',NULL,NULL,NULL,60,1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(10,3,2,5,4,1,'Deep plough Bogura silt loam & ridge beds','land_preparation','Bogura plot BOG-A1 SOP: Deep plough Bogura silt loam & ridge beds.','2026-10-26',NULL,'completed','approved',2,'2026-11-28 21:08:43',NULL,60,1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(11,3,2,5,4,2,'Plant sprouted BADC Diamant seed tubers','planting','Bogura plot BOG-A1 SOP: Plant sprouted BADC Diamant seed tubers.','2026-10-28',NULL,'completed','approved',2,'2026-11-28 21:08:43',NULL,60,1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(12,3,2,5,4,5,'First earthing-up & furrow irrigation','watering','Bogura plot BOG-A1 SOP: First earthing-up & furrow irrigation.','2026-11-29',NULL,'in_progress','unsubmitted',NULL,NULL,NULL,60,1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(13,3,2,5,4,6,'Inspect canopy for early/late blight','disease_check','Bogura plot BOG-A1 SOP: Inspect canopy for early/late blight.','2026-12-04',NULL,'pending','unsubmitted',NULL,NULL,NULL,60,1,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(14,4,2,6,4,4,'Apply straw mulch & check seedling vigor','maintenance','Inspect Bogura Chili Plot BOG-B1 for thrips and mulch around root zone.','2026-11-29',NULL,'pending','unsubmitted',NULL,NULL,NULL,50,1,'2026-11-28 21:08:43','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `farming_tasks` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `farms`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `farms` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  `slug` varchar(160) NOT NULL,
  `location` varchar(150) NOT NULL,
  `division` varchar(80) NOT NULL DEFAULT 'Dhaka',
  `address` text NOT NULL,
  `latitude` decimal(10,7) NOT NULL DEFAULT 23.8103000,
  `longitude` decimal(10,7) NOT NULL DEFAULT 90.4125000,
  `total_area_sqft` int(10) unsigned NOT NULL DEFAULT 10000,
  `available_area_sqft` int(10) unsigned NOT NULL DEFAULT 10000,
  `soil_info` varchar(255) DEFAULT NULL,
  `irrigation_facilities` varchar(255) DEFAULT NULL,
  `resources_json` longtext DEFAULT NULL,
  `images_json` longtext DEFAULT NULL,
  `description` text DEFAULT NULL,
  `status` enum('active','inactive','maintenance') NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`),
  KEY `idx_farms_division` (`division`),
  KEY `idx_farms_status` (`status`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `farms` WRITE;
/*!40000 ALTER TABLE `farms` DISABLE KEYS */;
INSERT INTO `farms` VALUES (1,'Savar Green Valley Farm','savar-green-valley','Savar, Dhaka','Dhaka','Plot 14, Birulia Agri Road, Savar, Dhaka 1340',23.8583000,90.2667000,15000,11250,'Fertile Alluvial Sandy Loam (pH 6.4)','Automated solar drip irrigation + deep tube well','[\"Solar Drip Network\",\"Organic Compost Unit\",\"Nursery Polyhouse\",\"Cold Sorting Shed\"]','[\"https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1000&q=80\"]','Flagship peri-urban AgroVerse farm 45 minutes from Dhaka offering weekend farm visits and live crop monitoring.','active','2026-11-28 21:08:43','2026-11-28 21:08:43'),(2,'Bogura Golden Soil Agro Estate','bogura-golden-soil','Sherpur, Bogura','Rajshahi','Karotoa Agro Zone, Sherpur, Bogura 5840',24.8465000,89.3773000,24000,18500,'Deep Silt Loam (pH 6.1) — Premier Potato & Chili Belt','Canal-fed furrow & micro-sprinkler system','[\"BADC Certified Seed Bank\",\"Tractor & Ridger Fleet\",\"Pheromone IPM Station\",\"Packhouse\"]','[\"https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1000&q=80\"]','Located in northern Bangladesh’s renowned vegetable belt, specializing in potatoes, chilies, and winter brassicas.','active','2026-11-28 21:08:43','2026-11-28 21:08:43'),(3,'Gazipur Eco Terrace Farm','gazipur-eco-terrace','Kapasia, Gazipur','Dhaka','Shitalakshya Green Corridor, Kapasia, Gazipur 1730',24.0023000,90.4264000,12000,9500,'Elevated Red-Brown Loam enriched with Vermicompost','Rainwater reservoir + gravity drip lines','[\"Vermicompost Facility\",\"Bamboo Trellis Blocks\",\"Organic Bio-Pesticide Lab\"]','[\"https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1000&q=80\"]','Flood-free Madhupur tract upland farm designed for safe leafy greens, cucumbers, and year-round tomatoes.','active','2026-11-28 21:08:43','2026-11-28 21:08:43'),(4,'Jashore Fresh Harvest Park','jashore-fresh-harvest','Chougachha, Jashore','Khulna','Kopotakkho Agro Park, Chougachha, Jashore 7410',23.1664000,89.2081000,20000,16500,'Rich Gangetic Floodplain Loam','Deep borewell & AWD paddy channels','[\"Dedicated Cooling Van\",\"Soil Moisture Sensors\",\"Rice Drying Yard\"]','[\"https://images.unsplash.com/photo-1523741543316-beb7fc7023d8?auto=format&fit=crop&w=1000&q=80\"]','High-efficiency southern farm cluster supporting both vegetable plots and aromatic rice cultivation.','active','2026-11-28 21:08:43','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `farms` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `game_achievements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `game_achievements` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(60) NOT NULL,
  `name` varchar(120) NOT NULL,
  `description` varchar(255) NOT NULL,
  `icon` varchar(40) NOT NULL DEFAULT 'sprout',
  `xp_reward` int(10) unsigned NOT NULL DEFAULT 100,
  `criteria_type` varchar(60) NOT NULL,
  `criteria_value` int(10) unsigned NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `game_achievements` WRITE;
/*!40000 ALTER TABLE `game_achievements` DISABLE KEYS */;
INSERT INTO `game_achievements` VALUES (1,'first_plot','Land Steward','Reserved your very first physical farm plot on AgroVerse.','map-pin',150,'plots_booked',1),(2,'first_cycle','Seed Planter','Started your first real-world farming cycle.','sprout',200,'cycles_started',1),(3,'verified_harvest','First Harvest','Completed a verified real-world harvest.','wheat',350,'harvests_completed',1),(4,'market_trader','Agro Merchant','Completed a transaction on the AgroVerse Marketplace.','store',250,'marketplace_trades',1),(5,'multi_crop','Crop Diversifier','Cultivated 3 or more distinct crops across Bangladesh.','award',400,'distinct_crops',3),(6,'eco_champion','Organic Guardian','Reached 1,000+ Farming XP through verified cycles.','trophy',500,'xp_total',1000);
/*!40000 ALTER TABLE `game_achievements` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `game_profiles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `game_profiles` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(10) unsigned NOT NULL,
  `xp` int(10) unsigned NOT NULL DEFAULT 0,
  `level` tinyint(3) unsigned NOT NULL DEFAULT 1,
  `level_title` varchar(80) NOT NULL DEFAULT 'Beginner Farmer',
  `streak_days` int(10) unsigned NOT NULL DEFAULT 0,
  `last_activity_date` date DEFAULT NULL,
  `total_cycles_started` int(10) unsigned NOT NULL DEFAULT 0,
  `total_cycles_completed` int(10) unsigned NOT NULL DEFAULT 0,
  `total_harvested_kg` decimal(10,2) NOT NULL DEFAULT 0.00,
  `progress_score` int(10) unsigned NOT NULL DEFAULT 0,
  `seasonal_points` int(10) unsigned NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  CONSTRAINT `fk_gp_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `game_profiles` WRITE;
/*!40000 ALTER TABLE `game_profiles` DISABLE KEYS */;
INSERT INTO `game_profiles` VALUES (1,5,680,2,'Skilled Farmer',6,'2026-11-29',3,1,32.50,78,420,'2026-11-28 21:08:43'),(2,6,1240,3,'Professional Farmer',14,'2026-11-29',4,2,86.00,92,810,'2026-11-28 21:08:43');
/*!40000 ALTER TABLE `game_profiles` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `harvests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `harvests` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `harvest_code` varchar(40) NOT NULL,
  `cycle_id` int(10) unsigned NOT NULL,
  `crop_id` int(10) unsigned NOT NULL,
  `customer_id` int(10) unsigned NOT NULL,
  `farmer_id` int(10) unsigned NOT NULL,
  `actual_harvest_date` date NOT NULL,
  `harvested_quantity_kg` decimal(10,2) NOT NULL,
  `quality_grade` enum('A+','A','B','C') NOT NULL DEFAULT 'A',
  `product_images_json` longtext DEFAULT NULL,
  `farmer_notes` text DEFAULT NULL,
  `verification_status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `verified_by` int(10) unsigned DEFAULT NULL,
  `verified_at` timestamp NULL DEFAULT NULL,
  `buyback_price_per_kg` decimal(10,2) NOT NULL DEFAULT 0.00,
  `decision_status` enum('pending','delivery_requested','farm_pickup','sold_to_agroverse','listed_on_marketplace') NOT NULL DEFAULT 'pending',
  `decided_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `harvest_code` (`harvest_code`),
  KEY `idx_harvests_cycle` (`cycle_id`),
  KEY `idx_harvests_customer` (`customer_id`),
  KEY `idx_harvests_verification` (`verification_status`),
  KEY `fk_harvests_crop` (`crop_id`),
  KEY `fk_harvests_farmer` (`farmer_id`),
  KEY `fk_harvests_verifier` (`verified_by`),
  CONSTRAINT `fk_harvests_crop` FOREIGN KEY (`crop_id`) REFERENCES `crops` (`id`),
  CONSTRAINT `fk_harvests_customer` FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_harvests_cycle` FOREIGN KEY (`cycle_id`) REFERENCES `farming_cycles` (`id`),
  CONSTRAINT `fk_harvests_farmer` FOREIGN KEY (`farmer_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_harvests_verifier` FOREIGN KEY (`verified_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `harvests` WRITE;
/*!40000 ALTER TABLE `harvests` DISABLE KEYS */;
INSERT INTO `harvests` VALUES (1,'HRV-2026-001',2,6,5,3,'2026-11-29',32.50,'A+','[\"https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=800&q=80\"]','Fresh morning-cut organic Palong Shak, washed and packed in ventilated crates.','approved',2,'2026-11-28 21:08:43',42.00,'pending',NULL,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(2,'HRV-2026-002',5,3,6,3,'2026-11-19',54.00,'A+','[\"https://images.unsplash.com/photo-1449300079323-02e209d9d3a6?auto=format&fit=crop&w=800&q=80\"]','Crisp trellis cucumbers harvested from Gazipur Terrace A1.','approved',2,'2026-11-19 21:08:43',46.00,'listed_on_marketplace','2026-11-20 21:08:43','2026-11-28 21:08:43','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `harvests` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `inventory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `inventory` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `harvest_id` int(10) unsigned DEFAULT NULL,
  `owner_id` int(10) unsigned NOT NULL,
  `crop_id` int(10) unsigned NOT NULL,
  `owner_type` enum('customer','agroverse') NOT NULL DEFAULT 'customer',
  `quality_grade` enum('A+','A','B','C') NOT NULL DEFAULT 'A',
  `total_quantity_kg` decimal(10,2) NOT NULL,
  `available_quantity_kg` decimal(10,2) NOT NULL,
  `reserved_quantity_kg` decimal(10,2) NOT NULL DEFAULT 0.00,
  `unit_price_bdt` decimal(10,2) NOT NULL DEFAULT 0.00,
  `pickup_location` varchar(200) DEFAULT NULL,
  `delivery_available` tinyint(1) NOT NULL DEFAULT 1,
  `status` enum('active','depleted','archived') NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_inventory_owner` (`owner_id`),
  KEY `idx_inventory_crop` (`crop_id`),
  KEY `fk_inventory_harvest` (`harvest_id`),
  CONSTRAINT `fk_inventory_crop` FOREIGN KEY (`crop_id`) REFERENCES `crops` (`id`),
  CONSTRAINT `fk_inventory_harvest` FOREIGN KEY (`harvest_id`) REFERENCES `harvests` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_inventory_owner` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `inventory` WRITE;
/*!40000 ALTER TABLE `inventory` DISABLE KEYS */;
INSERT INTO `inventory` VALUES (1,2,6,3,'customer','A+',44.00,44.00,0.00,62.00,'Kapasia, Gazipur',1,'active','2026-11-28 21:08:43','2026-11-28 21:08:43'),(2,NULL,2,1,'agroverse','A+',120.00,120.00,0.00,78.00,'Savar, Dhaka',1,'active','2026-11-28 21:08:43','2026-11-28 21:08:43'),(3,NULL,2,2,'agroverse','A',260.00,260.00,0.00,46.00,'Sherpur, Bogura',1,'active','2026-11-28 21:08:43','2026-11-28 21:08:43'),(4,NULL,2,12,'agroverse','A+',180.00,180.00,0.00,115.00,'Chougachha, Jashore',1,'active','2026-11-28 21:08:43','2026-11-28 21:08:43'),(5,NULL,6,9,'customer','A',35.00,35.00,0.00,72.00,'Savar, Dhaka',1,'active','2026-11-28 21:08:43','2026-11-28 21:08:43'),(6,NULL,2,5,'agroverse','A',55.00,55.00,0.00,145.00,'Sherpur, Bogura',1,'active','2026-11-28 21:08:43','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `inventory` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `marketplace_listings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `marketplace_listings` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `inventory_id` int(10) unsigned NOT NULL,
  `seller_id` int(10) unsigned NOT NULL,
  `crop_id` int(10) unsigned NOT NULL,
  `title` varchar(180) NOT NULL,
  `description` text DEFAULT NULL,
  `category` varchar(80) NOT NULL,
  `quality_grade` enum('A+','A','B','C') NOT NULL DEFAULT 'A',
  `price_per_kg` decimal(10,2) NOT NULL,
  `available_quantity_kg` decimal(10,2) NOT NULL,
  `images_json` longtext DEFAULT NULL,
  `pickup_location` varchar(200) NOT NULL,
  `division` varchar(80) NOT NULL DEFAULT 'Dhaka',
  `delivery_available` tinyint(1) NOT NULL DEFAULT 1,
  `is_agroverse_owned` tinyint(1) NOT NULL DEFAULT 0,
  `quality_verified` tinyint(1) NOT NULL DEFAULT 1,
  `status` enum('active','paused','sold_out','removed') NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_listings_status_cat` (`status`,`category`),
  KEY `idx_listings_division` (`division`),
  KEY `idx_listings_seller` (`seller_id`),
  KEY `fk_listings_inventory` (`inventory_id`),
  KEY `fk_listings_crop` (`crop_id`),
  CONSTRAINT `fk_listings_crop` FOREIGN KEY (`crop_id`) REFERENCES `crops` (`id`),
  CONSTRAINT `fk_listings_inventory` FOREIGN KEY (`inventory_id`) REFERENCES `inventory` (`id`),
  CONSTRAINT `fk_listings_seller` FOREIGN KEY (`seller_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `marketplace_listings` WRITE;
/*!40000 ALTER TABLE `marketplace_listings` DISABLE KEYS */;
INSERT INTO `marketplace_listings` VALUES (1,1,6,3,'Fresh Pesticide-Safe Trellis Cucumber (Gazipur)','Harvested directly from Gazipur Eco Terrace Plot A1. Crisp, sweet, and zero chemical residue.','Vine Vegetable','A+',62.00,44.00,'[\"https://images.unsplash.com/photo-1449300079323-02e209d9d3a6?auto=format&fit=crop&w=800&q=80\"]','Kapasia, Gazipur','Dhaka',1,0,1,'active','2026-11-28 21:08:43','2026-11-28 21:08:43'),(2,2,2,1,'AgroVerse Verified Vine-Ripened BARI Tomatoes','Directly sourced via AgroVerse Savar Green Valley buyback pool. Grade A+ sorting.','Fruit Vegetable','A+',78.00,120.00,'[\"https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80\"]','Savar, Dhaka','Dhaka',1,1,1,'active','2026-11-28 21:08:43','2026-11-28 21:08:43'),(3,3,2,2,'Bogura Diamant Farm-Fresh Potatoes (5kg+ Packs)','Clean alluvial-soil potatoes graded at Bogura Golden Soil Agro Estate.','Root & Tuber','A',46.00,260.00,'[\"https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80\"]','Sherpur, Bogura','Rajshahi',1,1,1,'active','2026-11-28 21:08:43','2026-11-28 21:08:43'),(4,4,2,12,'Jashore Aromatic Chinigura Rice (Single-Farm Traceable)','Sun-dried, freshly milled fragrant Chinigura paddy from Jashore Fresh Harvest Park.','Grain & Cereal','A+',115.00,180.00,'[\"https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=800&q=80\"]','Chougachha, Jashore','Khulna',1,1,1,'active','2026-11-28 21:08:43','2026-11-28 21:08:43'),(5,5,6,9,'Sweet Winter Kuroda Carrots (Organic Beds)','Crunchy, bright orange carrots harvested from sandy organic beds.','Root & Tuber','A',72.00,35.00,'[\"https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=800&q=80\"]','Savar, Dhaka','Dhaka',1,0,1,'active','2026-11-28 21:08:43','2026-11-28 21:08:43'),(6,6,2,5,'Bogura Green & Red Heritage Chilies','Hand-picked spicy chilies with farm-to-door cold packaging.','Spice Crop','A',145.00,55.00,'[\"https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=800&q=80\"]','Sherpur, Bogura','Rajshahi',1,1,1,'active','2026-11-28 21:08:43','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `marketplace_listings` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `notifications` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(10) unsigned NOT NULL,
  `type` varchar(60) NOT NULL,
  `title` varchar(180) NOT NULL,
  `message` text NOT NULL,
  `link` varchar(255) DEFAULT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `metadata_json` longtext DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_notif_user_read` (`user_id`,`is_read`),
  CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` VALUES (1,5,'harvest_approved','Spinach Harvest Verified (32.5 kg)!','Your Savar Plot A2 Spinach harvest is Grade A+ verified. Choose delivery, buyback, or marketplace listing.','/harvests',0,NULL,'2026-11-28 21:08:43'),(2,5,'stage_update','Tomato Cycle Entered Fruiting Stage','Abdul Karim completed flowering inspection on Plot SAV-A1. Virtual farm updated!','/virtual-farm',0,NULL,'2026-11-28 21:08:43'),(3,2,'verification_needed','New Field Evidence Awaiting Review','Farmer Abdul Karim submitted evidence for Tomato Cycle CYC-2026-001.','/admin/verifications',0,NULL,'2026-11-28 21:08:43'),(4,2,'payment_pending','Manual bKash Deposit Pending Verification','Tanvir Hasan submitted a ৳5,000 bKash deposit (Ref: BKS9823410AG).','/admin/verifications',0,NULL,'2026-11-28 21:08:43');
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `order_items` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` int(10) unsigned NOT NULL,
  `listing_id` int(10) unsigned NOT NULL,
  `inventory_id` int(10) unsigned NOT NULL,
  `seller_id` int(10) unsigned NOT NULL,
  `crop_name` varchar(120) NOT NULL,
  `quantity_kg` decimal(10,2) NOT NULL,
  `unit_price_bdt` decimal(10,2) NOT NULL,
  `subtotal_bdt` decimal(12,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_order_items_order` (`order_id`),
  KEY `fk_oi_listing` (`listing_id`),
  KEY `fk_oi_inventory` (`inventory_id`),
  KEY `fk_oi_seller` (`seller_id`),
  CONSTRAINT `fk_oi_inventory` FOREIGN KEY (`inventory_id`) REFERENCES `inventory` (`id`),
  CONSTRAINT `fk_oi_listing` FOREIGN KEY (`listing_id`) REFERENCES `marketplace_listings` (`id`),
  CONSTRAINT `fk_oi_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_oi_seller` FOREIGN KEY (`seller_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `order_items` WRITE;
/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
INSERT INTO `order_items` VALUES (1,1,1,1,6,'Cucumber',10.00,62.00,620.00);
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `orders` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_code` varchar(40) NOT NULL,
  `buyer_id` int(10) unsigned NOT NULL,
  `subtotal_bdt` decimal(12,2) NOT NULL,
  `delivery_fee_bdt` decimal(12,2) NOT NULL DEFAULT 0.00,
  `commission_bdt` decimal(12,2) NOT NULL DEFAULT 0.00,
  `total_amount_bdt` decimal(12,2) NOT NULL,
  `payment_method` enum('wallet','bkash','nagad','sslcommerz','manual') NOT NULL DEFAULT 'wallet',
  `payment_status` enum('pending','paid','failed','refunded') NOT NULL DEFAULT 'paid',
  `fulfillment_type` enum('delivery','farm_pickup') NOT NULL DEFAULT 'delivery',
  `delivery_address` text DEFAULT NULL,
  `status` enum('pending','confirmed','processing','ready_for_pickup','out_for_delivery','delivered','cancelled','refunded') NOT NULL DEFAULT 'confirmed',
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `order_code` (`order_code`),
  KEY `idx_orders_buyer` (`buyer_id`),
  KEY `idx_orders_status` (`status`),
  CONSTRAINT `fk_orders_buyer` FOREIGN KEY (`buyer_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
INSERT INTO `orders` VALUES (1,'ORD-2026-5001',5,620.00,80.00,31.00,700.00,'wallet','paid','delivery','House 12, Dhanmondi 27, Dhaka','delivered',NULL,'2026-11-28 21:08:43','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `payment_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `payment_records` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(10) unsigned NOT NULL,
  `wallet_transaction_id` int(10) unsigned DEFAULT NULL,
  `gateway` enum('bkash','nagad','sslcommerz','manual','wallet') NOT NULL,
  `external_tx_id` varchar(120) DEFAULT NULL,
  `idempotency_key` varchar(120) DEFAULT NULL,
  `amount_bdt` decimal(14,2) NOT NULL,
  `purpose` varchar(80) NOT NULL DEFAULT 'wallet_deposit',
  `purpose_ref_id` int(10) unsigned DEFAULT NULL,
  `sender_account` varchar(80) DEFAULT NULL,
  `proof_url` varchar(500) DEFAULT NULL,
  `status` enum('pending','verified','completed','failed','rejected','refunded') NOT NULL DEFAULT 'pending',
  `verified_by` int(10) unsigned DEFAULT NULL,
  `verified_at` timestamp NULL DEFAULT NULL,
  `raw_payload_json` longtext DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `idempotency_key` (`idempotency_key`),
  KEY `idx_payments_user` (`user_id`),
  KEY `idx_payments_status` (`status`),
  KEY `fk_payments_wtx` (`wallet_transaction_id`),
  KEY `fk_payments_verifier` (`verified_by`),
  CONSTRAINT `fk_payments_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_payments_verifier` FOREIGN KEY (`verified_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_payments_wtx` FOREIGN KEY (`wallet_transaction_id`) REFERENCES `wallet_transactions` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `payment_records` WRITE;
/*!40000 ALTER TABLE `payment_records` DISABLE KEYS */;
INSERT INTO `payment_records` VALUES (1,5,NULL,'bkash','BKS9823410AG','seed-pay-pending-1',5000.00,'wallet_deposit',NULL,'01911000005',NULL,'pending',NULL,NULL,NULL,'2026-11-28 21:08:43','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `payment_records` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `permissions` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(80) NOT NULL,
  `module` varchar(60) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `permissions` WRITE;
/*!40000 ALTER TABLE `permissions` DISABLE KEYS */;
INSERT INTO `permissions` VALUES (1,'farms.read','farms','View farms and plots','2026-11-28 21:08:43'),(2,'farms.manage','farms','Create and edit farms and plots','2026-11-28 21:08:43'),(3,'cycles.create','farming','Start farming cycles','2026-11-28 21:08:43'),(4,'cycles.manage','farming','Approve cycles and assign farmers','2026-11-28 21:08:43'),(5,'tasks.execute','operations','Update assigned tasks and upload evidence','2026-11-28 21:08:43'),(6,'tasks.verify','operations','Review and verify farmer evidence','2026-11-28 21:08:43'),(7,'harvests.submit','harvest','Record harvest yields','2026-11-28 21:08:43'),(8,'harvests.verify','harvest','Approve harvest records','2026-11-28 21:08:43'),(9,'marketplace.trade','marketplace','Buy and sell verified harvests','2026-11-28 21:08:43'),(10,'wallet.use','finance','Manage personal wallet and deposits','2026-11-28 21:08:43'),(11,'finance.manage','finance','Verify payments and view revenue reports','2026-11-28 21:08:43'),(12,'system.configure','system','Manage admins, gateways, commissions, audit logs','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `permissions` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `plot_bookings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `plot_bookings` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `booking_code` varchar(40) NOT NULL,
  `plot_id` int(10) unsigned NOT NULL,
  `customer_id` int(10) unsigned NOT NULL,
  `allocation_model` enum('dedicated','shared') NOT NULL DEFAULT 'dedicated',
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `rent_amount_bdt` decimal(12,2) NOT NULL,
  `service_fee_bdt` decimal(12,2) NOT NULL DEFAULT 0.00,
  `total_amount_bdt` decimal(12,2) NOT NULL,
  `payment_status` enum('pending','paid','refunded') NOT NULL DEFAULT 'pending',
  `status` enum('pending','confirmed','active','completed','cancelled') NOT NULL DEFAULT 'pending',
  `contract_accepted` tinyint(1) NOT NULL DEFAULT 1,
  `terms_snapshot_json` longtext DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `booking_code` (`booking_code`),
  KEY `idx_bookings_plot_dates` (`plot_id`,`start_date`,`end_date`,`status`),
  KEY `idx_bookings_customer` (`customer_id`),
  CONSTRAINT `fk_bookings_customer` FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_bookings_plot` FOREIGN KEY (`plot_id`) REFERENCES `farm_plots` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `plot_bookings` WRITE;
/*!40000 ALTER TABLE `plot_bookings` DISABLE KEYS */;
INSERT INTO `plot_bookings` VALUES (1,'BK-2026-1001',1,5,'dedicated','2026-09-28','2026-12-29',1800.00,450.00,2250.00,'paid','active',1,'{\"model\":\"dedicated\",\"riskDisclosed\":true}','2026-11-28 21:08:43','2026-11-28 21:08:43'),(2,'BK-2026-1002',2,5,'dedicated','2026-10-15','2026-12-14',1700.00,400.00,2100.00,'paid','active',1,'{\"model\":\"dedicated\",\"riskDisclosed\":true}','2026-11-28 21:08:43','2026-11-28 21:08:43'),(3,'BK-2026-1003',5,5,'dedicated','2026-10-26','2027-01-28',3200.00,750.00,3950.00,'paid','active',1,'{\"model\":\"dedicated\",\"riskDisclosed\":true}','2026-11-28 21:08:43','2026-11-28 21:08:43'),(4,'BK-2026-1004',6,6,'dedicated','2026-11-15','2027-02-17',1600.00,400.00,2000.00,'paid','active',1,'{\"model\":\"dedicated\",\"riskDisclosed\":true}','2026-11-28 21:08:43','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `plot_bookings` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `reviews` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` int(10) unsigned NOT NULL,
  `listing_id` int(10) unsigned NOT NULL,
  `reviewer_id` int(10) unsigned NOT NULL,
  `seller_id` int(10) unsigned NOT NULL,
  `rating` tinyint(3) unsigned NOT NULL,
  `comment` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_review_order_listing` (`order_id`,`listing_id`,`reviewer_id`),
  KEY `fk_rev_listing` (`listing_id`),
  KEY `fk_rev_reviewer` (`reviewer_id`),
  KEY `fk_rev_seller` (`seller_id`),
  CONSTRAINT `fk_rev_listing` FOREIGN KEY (`listing_id`) REFERENCES `marketplace_listings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rev_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rev_reviewer` FOREIGN KEY (`reviewer_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_rev_seller` FOREIGN KEY (`seller_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `reviews` WRITE;
/*!40000 ALTER TABLE `reviews` DISABLE KEYS */;
INSERT INTO `reviews` VALUES (1,1,1,5,6,5,'Super crisp cucumbers! Arrived fresh within 6 hours of Gazipur harvest.','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `reviews` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `role_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `role_permissions` (
  `role_id` int(10) unsigned NOT NULL,
  `permission_id` int(10) unsigned NOT NULL,
  PRIMARY KEY (`role_id`,`permission_id`),
  KEY `fk_rp_perm` (`permission_id`),
  CONSTRAINT `fk_rp_perm` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rp_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `role_permissions` WRITE;
/*!40000 ALTER TABLE `role_permissions` DISABLE KEYS */;
INSERT INTO `role_permissions` VALUES (1,1),(1,3),(1,9),(1,10),(2,1),(2,5),(2,7),(3,1),(3,2),(3,4),(3,6),(3,8),(3,9),(3,11),(4,1),(4,2),(4,3),(4,4),(4,5),(4,6),(4,7),(4,8),(4,9),(4,10),(4,11),(4,12);
/*!40000 ALTER TABLE `role_permissions` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `roles` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  `display_name` varchar(80) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'customer','Customer','Rents plots, cultivates crops virtually & physically, trades harvests','2026-11-28 21:08:43'),(2,'farmer','Field Farmer','Executes physical farming tasks and submits verified field evidence','2026-11-28 21:08:43'),(3,'admin','Farm Administrator','Manages farms, plots, cycles, verifications, marketplace, and reports','2026-11-28 21:08:43'),(4,'super_admin','Super Administrator','Full platform control, gateways, commissions, settings, and audit logs','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `system_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `system_settings` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `setting_key` varchar(100) NOT NULL,
  `setting_value` text NOT NULL,
  `value_type` enum('string','number','boolean','json') NOT NULL DEFAULT 'string',
  `category` varchar(60) NOT NULL DEFAULT 'general',
  `description` varchar(255) DEFAULT NULL,
  `updated_by` int(10) unsigned DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `setting_key` (`setting_key`),
  KEY `fk_settings_updater` (`updated_by`),
  CONSTRAINT `fk_settings_updater` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `system_settings` WRITE;
/*!40000 ALTER TABLE `system_settings` DISABLE KEYS */;
INSERT INTO `system_settings` VALUES (1,'platform_commission_percent','5','number','finance','Marketplace sales commission percentage retained by AgroVerse',1,'2026-11-28 21:08:43'),(2,'delivery_base_fee_bdt','80','number','logistics','Base home delivery fee inside Dhaka division (BDT)',1,'2026-11-28 21:08:43'),(3,'manual_payment_verification','true','boolean','payments','Allow manual bKash/Nagad/Bank payment verification during rollout',1,'2026-11-28 21:08:43'),(4,'bkash_merchant_number','01700-000888','string','payments','AgroVerse bKash Merchant Account Number',1,'2026-11-28 21:08:43'),(5,'nagad_merchant_number','01800-000999','string','payments','AgroVerse Nagad Merchant Account Number',1,'2026-11-28 21:08:43'),(6,'sslcommerz_mode','sandbox','string','payments','SSLCommerz gateway mode (sandbox or live)',1,'2026-11-28 21:08:43'),(7,'risk_disclosure_text','Agricultural production depends on natural weather, soil, and biological conditions. AgroVerse provides transparent tracking and verified agronomy but does not guarantee crop yields or financial returns.','string','legal','Mandatory pre-booking agricultural risk disclosure',1,'2026-11-28 21:08:43');
/*!40000 ALTER TABLE `system_settings` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `task_evidence`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `task_evidence` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `task_id` int(10) unsigned NOT NULL,
  `farmer_id` int(10) unsigned NOT NULL,
  `description` text NOT NULL,
  `media_urls_json` longtext DEFAULT NULL,
  `used_materials_json` longtext DEFAULT NULL,
  `input_quantity` varchar(120) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `has_issue` tinyint(1) NOT NULL DEFAULT 0,
  `issue_type` varchar(80) DEFAULT NULL,
  `issue_severity` enum('none','low','medium','high','critical') NOT NULL DEFAULT 'none',
  `offline_draft_id` varchar(80) DEFAULT NULL,
  `submitted_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_evidence_task` (`task_id`),
  KEY `fk_evidence_farmer` (`farmer_id`),
  CONSTRAINT `fk_evidence_farmer` FOREIGN KEY (`farmer_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_evidence_task` FOREIGN KEY (`task_id`) REFERENCES `farming_tasks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `task_evidence` WRITE;
/*!40000 ALTER TABLE `task_evidence` DISABLE KEYS */;
INSERT INTO `task_evidence` VALUES (1,1,3,'Completed \"Prepare raised soil beds & apply vermicompost\" on plot SAV-A1. Plants show vigorous foliage and uniform cluster development.','[\"https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80\"]','[\"Vermicompost\",\"Neem Bio-Spray\"]','Standard field kit','Zero pest damage observed; drip pressure verified at 1.2 bar.',0,NULL,'none',NULL,'2026-11-28 21:08:43'),(2,2,3,'Completed \"Transplant BARI Tomato-14 seedlings\" on plot SAV-A1. Plants show vigorous foliage and uniform cluster development.','[\"https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80\"]','[\"Vermicompost\",\"Neem Bio-Spray\"]','Standard field kit','Zero pest damage observed; drip pressure verified at 1.2 bar.',0,NULL,'none',NULL,'2026-11-28 21:08:43'),(3,3,3,'Completed \"Check root establishment & drip moisture\" on plot SAV-A1. Plants show vigorous foliage and uniform cluster development.','[\"https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80\"]','[\"Vermicompost\",\"Neem Bio-Spray\"]','Standard field kit','Zero pest damage observed; drip pressure verified at 1.2 bar.',0,NULL,'none',NULL,'2026-11-28 21:08:43'),(4,4,3,'Completed \"Install bamboo trellis stakes & tie stems\" on plot SAV-A1. Plants show vigorous foliage and uniform cluster development.','[\"https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80\"]','[\"Vermicompost\",\"Neem Bio-Spray\"]','Standard field kit','Zero pest damage observed; drip pressure verified at 1.2 bar.',0,NULL,'none',NULL,'2026-11-28 21:08:43'),(5,5,3,'Completed \"Apply organic NPK & calcium foliar boost\" on plot SAV-A1. Plants show vigorous foliage and uniform cluster development.','[\"https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80\"]','[\"Vermicompost\",\"Neem Bio-Spray\"]','2.5 kg organic NPK + 400ml Calcium spray','Zero pest damage observed; drip pressure verified at 1.2 bar.',0,NULL,'none',NULL,'2026-11-28 21:08:43'),(6,6,3,'Completed \"Inspect flowering clusters & pollination\" on plot SAV-A1. Plants show vigorous foliage and uniform cluster development.','[\"https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80\"]','[\"Vermicompost\",\"Neem Bio-Spray\"]','Standard field kit','Zero pest damage observed; drip pressure verified at 1.2 bar.',0,NULL,'none',NULL,'2026-11-28 21:08:43'),(7,7,3,'Completed \"Fruit cluster sizing & pest inspection\" on plot SAV-A1. Plants show vigorous foliage and uniform cluster development.','[\"https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80\"]','[\"Vermicompost\",\"Neem Bio-Spray\"]','Standard field kit','Zero pest damage observed; drip pressure verified at 1.2 bar.',0,NULL,'none',NULL,'2026-11-28 21:08:43');
/*!40000 ALTER TABLE `task_evidence` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `user_achievements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `user_achievements` (
  `user_id` int(10) unsigned NOT NULL,
  `achievement_id` int(10) unsigned NOT NULL,
  `unlocked_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`user_id`,`achievement_id`),
  KEY `fk_ua_ach` (`achievement_id`),
  CONSTRAINT `fk_ua_ach` FOREIGN KEY (`achievement_id`) REFERENCES `game_achievements` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ua_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `user_achievements` WRITE;
/*!40000 ALTER TABLE `user_achievements` DISABLE KEYS */;
INSERT INTO `user_achievements` VALUES (5,1,'2026-11-28 21:08:43'),(5,2,'2026-11-28 21:08:43'),(6,1,'2026-11-28 21:08:43'),(6,3,'2026-11-28 21:08:43'),(6,6,'2026-11-28 21:08:43');
/*!40000 ALTER TABLE `user_achievements` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `role_id` int(10) unsigned NOT NULL,
  `full_name` varchar(120) NOT NULL,
  `email` varchar(191) NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `password_hash` varchar(255) NOT NULL,
  `address` text DEFAULT NULL,
  `division` varchar(80) DEFAULT 'Dhaka',
  `avatar_url` varchar(500) DEFAULT NULL,
  `status` enum('active','suspended','pending') NOT NULL DEFAULT 'active',
  `is_verified_seller` tinyint(1) NOT NULL DEFAULT 0,
  `last_login_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_users_role` (`role_id`),
  KEY `idx_users_status` (`status`),
  CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,4,'Rafiqul Islam','superadmin@agroverse.bd','+8801711000001','$2b$10$Q/2IEq/AoiKTfAX6WCNYH.rsCFFrKb3/J0z3DYSQzj8kC7UxlXit6','Gulshan-2, Dhaka','Dhaka',NULL,'active',1,'2026-11-28 21:29:06','2026-11-28 21:08:43','2026-11-28 21:29:06'),(2,3,'Farhana Akter','admin@agroverse.bd','+8801711000002','$2b$10$Q/2IEq/AoiKTfAX6WCNYH.rsCFFrKb3/J0z3DYSQzj8kC7UxlXit6','Banani, Dhaka','Dhaka',NULL,'active',1,'2026-11-28 21:28:18','2026-11-28 21:08:43','2026-11-28 21:28:18'),(3,2,'Abdul Karim','karim.farmer@agroverse.bd','+8801811000003','$2b$10$Q/2IEq/AoiKTfAX6WCNYH.rsCFFrKb3/J0z3DYSQzj8kC7UxlXit6','Savar Agri Hub, Dhaka','Dhaka',NULL,'active',0,'2026-11-28 21:27:02','2026-11-28 21:08:43','2026-11-28 21:27:02'),(4,2,'Abdur Rahim','rahim.farmer@agroverse.bd','+8801811000004','$2b$10$Q/2IEq/AoiKTfAX6WCNYH.rsCFFrKb3/J0z3DYSQzj8kC7UxlXit6','Sherpur Road, Bogura','Rajshahi',NULL,'active',0,NULL,'2026-11-28 21:08:43','2026-11-28 21:08:43'),(5,1,'Tanvir Hasan','tanvir@agroverse.bd','+8801911000005','$2b$10$Q/2IEq/AoiKTfAX6WCNYH.rsCFFrKb3/J0z3DYSQzj8kC7UxlXit6','Dhanmondi 27, Dhaka','Dhaka',NULL,'active',1,'2026-11-28 21:29:26','2026-11-28 21:08:43','2026-11-28 21:29:26'),(6,1,'Nusrat Jahan','nusrat@agroverse.bd','+8801911000006','$2b$10$Q/2IEq/AoiKTfAX6WCNYH.rsCFFrKb3/J0z3DYSQzj8kC7UxlXit6','Uttara Sector 7, Dhaka','Dhaka',NULL,'active',1,NULL,'2026-11-28 21:08:43','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `wallet_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `wallet_transactions` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `wallet_id` int(10) unsigned NOT NULL,
  `user_id` int(10) unsigned NOT NULL,
  `reference_code` varchar(60) NOT NULL,
  `idempotency_key` varchar(120) DEFAULT NULL,
  `tx_type` enum('deposit','booking_payment','package_payment','service_payment','marketplace_purchase','marketplace_sale','buyback_payout','refund','commission','withdrawal') NOT NULL,
  `direction` enum('credit','debit') NOT NULL,
  `amount_bdt` decimal(14,2) NOT NULL,
  `balance_before_bdt` decimal(14,2) NOT NULL,
  `balance_after_bdt` decimal(14,2) NOT NULL,
  `status` enum('pending','completed','failed','reversed') NOT NULL DEFAULT 'completed',
  `description` varchar(255) NOT NULL,
  `metadata_json` longtext DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `reference_code` (`reference_code`),
  UNIQUE KEY `idempotency_key` (`idempotency_key`),
  KEY `idx_wtx_wallet` (`wallet_id`),
  KEY `idx_wtx_user` (`user_id`),
  KEY `idx_wtx_type` (`tx_type`),
  CONSTRAINT `fk_wtx_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_wtx_wallet` FOREIGN KEY (`wallet_id`) REFERENCES `wallets` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `wallet_transactions` WRITE;
/*!40000 ALTER TABLE `wallet_transactions` DISABLE KEYS */;
INSERT INTO `wallet_transactions` VALUES (1,5,5,'WTX-SEED-001','seed-dep-1','deposit','credit',32000.00,0.00,32000.00,'completed','Initial bKash wallet top-up',NULL,'2026-11-28 21:08:43'),(2,5,5,'WTX-SEED-002','seed-bk-1','booking_payment','debit',6300.00,32000.00,25700.00,'completed','Plot leases for SAV-A1, SAV-A2 & BOG-A1',NULL,'2026-11-28 21:08:43'),(3,5,5,'WTX-SEED-003','seed-ord-1','marketplace_purchase','debit',700.00,25700.00,25000.00,'completed','Marketplace order ORD-2026-5001',NULL,'2026-11-28 21:08:43');
/*!40000 ALTER TABLE `wallet_transactions` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `wallets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `wallets` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(10) unsigned NOT NULL,
  `available_balance_bdt` decimal(14,2) NOT NULL DEFAULT 0.00,
  `pending_balance_bdt` decimal(14,2) NOT NULL DEFAULT 0.00,
  `total_deposited_bdt` decimal(14,2) NOT NULL DEFAULT 0.00,
  `total_spent_bdt` decimal(14,2) NOT NULL DEFAULT 0.00,
  `total_earned_bdt` decimal(14,2) NOT NULL DEFAULT 0.00,
  `currency` varchar(10) NOT NULL DEFAULT 'BDT',
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  CONSTRAINT `fk_wallets_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `wallets` WRITE;
/*!40000 ALTER TABLE `wallets` DISABLE KEYS */;
INSERT INTO `wallets` VALUES (1,1,0.00,0.00,0.00,0.00,0.00,'BDT','2026-11-28 21:08:43'),(2,2,0.00,0.00,0.00,0.00,0.00,'BDT','2026-11-28 21:08:43'),(3,3,0.00,0.00,0.00,0.00,0.00,'BDT','2026-11-28 21:08:43'),(4,4,0.00,0.00,0.00,0.00,0.00,'BDT','2026-11-28 21:08:43'),(5,5,25000.00,5000.00,32000.00,0.00,0.00,'BDT','2026-11-28 21:08:43'),(6,6,18500.00,0.00,20000.00,0.00,0.00,'BDT','2026-11-28 21:08:43');
/*!40000 ALTER TABLE `wallets` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

