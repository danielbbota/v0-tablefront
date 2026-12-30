/**
 * Chat assistant storage (Neon database "tablefront-chat").
 * Applied automatically by lib/chat/db.ts on first use; every statement is
 * idempotent, so it can also be pasted into the Neon SQL editor.
 * No IP address is stored with a conversation.
 */
export const CHAT_SCHEMA = `
create table if not exists chat_conversations (
  id uuid primary key default gen_random_uuid(),
  -- SHA-256 of the secret the visitor's browser holds; needed to add to the conversation.
  token_hash text not null,
  started_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  language text not null,
  start_page text not null,
  business_type text,
  business_name text,
  email text,
  is_lead boolean not null default false,
  lead_notified_at timestamptz
);

create index if not exists chat_conversations_started_at_idx on chat_conversations (started_at);

create table if not exists chat_messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references chat_conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_conversation_idx on chat_messages (conversation_id, id);

-- Daily message counter per visitor, to stop abuse. The key is a salted hash
-- that changes every day and is never linked to a conversation.
create table if not exists chat_rate_limits (
  key_hash text not null,
  day date not null,
  count integer not null default 0,
  primary key (key_hash, day)
);
`
