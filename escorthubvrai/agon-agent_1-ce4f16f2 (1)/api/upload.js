import supabase from './db-client.js';
import { applyCors, getAuthUser, isAdminUser } from './_helpers.js';

const BUCKET = 'media';
const MAX_BYTES = 2 * 1024 * 1024;

export default async function handler(req, res) {
  if (applyCors(req, res)) return;

  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });

    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Authentification requise' });

    const body = req.body || {};
    const { fileName, fileBase64, contentType } = body;
    if (!fileBase64) return res.status(400).json({ error: 'Aucun fichier reçu' });

    const buffer = Buffer.from(fileBase64, 'base64');
    if (!buffer.length) return res.status(400).json({ error: 'Fichier vide' });
    if (buffer.length > MAX_BYTES) return res.status(400).json({ error: 'Image trop lourde (max 4 Mo)' });

    const safeName = String(fileName || 'image.jpg')
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .slice(-60);
    const folder = body.folder === 'profiles' ? 'profiles' : 'annonces';
    if (folder === 'profiles' && !(await isAdminUser(user))) {
      return res.status(403).json({ error: 'Réservé à l’administration' });
    }
    const path = `${folder}/${user.id}/${Date.now()}-${safeName}`;

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, buffer, { contentType: contentType || 'image/jpeg', upsert: true });

    if (error) {
      // Le bucket public n'autorise pas l'écriture via la clé publique :
      // on conserve alors le média en ligne (data URL) pour ne jamais bloquer l'utilisateur.
      console.warn('Storage indisponible, repli sur un média intégré:', error.message);
      const inline = `data:${contentType || 'image/jpeg'};base64,${fileBase64}`;
      return res.status(200).json({ url: inline, path: null, stored: 'inline' });
    }

    const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(path);
    return res.status(200).json({ url: urlData.publicUrl, path, stored: 'bucket' });
  } catch (err) {
    console.error('API upload error:', err);
    return res.status(500).json({ error: err.message || 'Erreur serveur' });
  }
}
