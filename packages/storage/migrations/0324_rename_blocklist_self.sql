-- 心腹：App 改名后 app_blocklist 里的自我屏蔽默认行还是旧品牌。
-- blocklist 按 app_id（bundle id / exe 名）与展示名双向匹配，所以旧别名留着也能继续命中；
-- 这里补上新 bundle id work.mofa.mofabang，并把默认行的展示名改成「心腹」，否则用户在
-- 「电脑操作 › 权限」里看到自我屏蔽项仍写着 Pi Bot。用户自己改过的行（source='user'）不动。
INSERT INTO app_blocklist(app_id,name,source,removable,created_at)
SELECT 'work.mofa.mofabang','心腹','default',0,strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE NOT EXISTS (SELECT 1 FROM app_blocklist WHERE app_id='work.mofa.mofabang');

UPDATE app_blocklist SET name='心腹'
WHERE source='default' AND removable=0 AND name='Pi Bot';