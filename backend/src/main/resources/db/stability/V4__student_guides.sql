-- Leave pre-existing accounts unenrolled. The registration handler sets the initial value.
ALTER TABLE users ADD COLUMN IF NOT EXISTS guide_history text;
