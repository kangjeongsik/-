-- Prepare only. Never execute against production without review and explicit activation.
BEGIN;
CREATE TABLE IF NOT EXISTS keepsake_delivery_media(
 revision text NOT NULL CHECK(revision='2027-gold-v1'),
 style text NOT NULL CHECK(style IN ('modern','traditional')),
 wish text NOT NULL CHECK(wish IN ('wealth','relationship','achievement','peace')),
 kind text NOT NULL CHECK(kind IN ('video','card','wallpaper')),
 mime text NOT NULL CHECK((kind='video' AND mime='video/mp4') OR (kind='card' AND mime='image/png') OR (kind='wallpaper' AND mime='image/jpeg')),
 sha256 text NOT NULL CHECK(sha256 ~ '^[a-f0-9]{64}$'),
 content bytea NOT NULL CHECK(octet_length(content) BETWEEN 1 AND 20971520),
 PRIMARY KEY(revision,style,wish,kind),
 CHECK(style='modern' OR kind<>'wallpaper')
);
CREATE TABLE IF NOT EXISTS keepsake_delivery_grants(
 order_id text PRIMARY KEY,
 token_hash text NOT NULL UNIQUE CHECK(token_hash ~ '^[a-f0-9]{64}$'),
 product text NOT NULL CHECK(product IN ('annual','premium')),
 style text NOT NULL CHECK(style IN ('modern','traditional')),
 wish text NOT NULL CHECK(wish IN ('wealth','relationship','achievement','peace')),
 revision text NOT NULL CHECK(revision='2027-gold-v1'),
 amount integer NOT NULL CHECK(amount=2000),
 provider text NOT NULL CHECK(length(provider) BETWEEN 1 AND 50 AND lower(provider) NOT IN ('mock','test','demo','rehearsal','unknown')),
 provider_receipt_hash text NOT NULL UNIQUE CHECK(provider_receipt_hash ~ '^[a-f0-9]{64}$'),
 status text NOT NULL CHECK(status IN ('PAID','REFUNDED','CANCELLED')),
 verified_at timestamptz NOT NULL,
 CHECK(product='premium' OR style='modern')
);
REVOKE ALL ON keepsake_delivery_media,keepsake_delivery_grants FROM PUBLIC;
COMMIT;
