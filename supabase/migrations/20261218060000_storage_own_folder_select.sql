-- Allow authenticated users to SELECT objects inside their own UID folder
-- across private media buckets (`stories`, `post-media`, `reels`, `thumbnails`)
-- so `upsert: true` uploads and immediate post-upload reads succeed before the
-- referencing row exists in `public.stories`, `public.posts`, or `public.reels`.
CREATE POLICY "Users view their own uploaded private media"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = ANY (ARRAY['stories'::text, 'post-media'::text, 'reels'::text, 'thumbnails'::text])
  AND (storage.foldername(name))[1] = ((SELECT auth.uid())::text)
);
