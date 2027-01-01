ALTER TABLE messages
  ADD COLUMN IF NOT EXISTS client_message_id UUID,
  ADD COLUMN IF NOT EXISTS payload_hash TEXT;

UPDATE messages
SET client_message_id = id
WHERE client_message_id IS NULL;

ALTER TABLE messages
  ALTER COLUMN client_message_id SET DEFAULT gen_random_uuid(),
  ALTER COLUMN client_message_id SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_sender_client_id
  ON messages(sender_id, client_message_id);
