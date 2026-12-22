-- 心腹：主 Bot 的旧名字是「Pi」，改名后新建的库已经是「心腹」。
-- 这里把已有的主 Bot 也改过来，否则老用户升级后侧边栏还写着 Pi。
-- 只动 is_main = 1 且名字仍等于 "Pi" 的那一条；用户自己改过名字的不碰。
-- 名字唯一性由 0034 的 unique-bot-names 步骤保证：改名前先看「心腹」是否已被占用，
-- 占用时留原名（用户的命名优先于我们的品牌）。
UPDATE bots
SET name = '心腹'
WHERE is_main = 1
  AND name = 'Pi'
  AND archived_at IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM bots AS other
    WHERE other.archived_at IS NULL
      AND other.is_main = 0
      AND lower(trim(other.name)) = '心腹'
  );
