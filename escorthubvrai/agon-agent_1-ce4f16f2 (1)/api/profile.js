import supabase from './db-client.js';
import { applyCors, getAuthUser, ensureProfile } from './_helpers.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;

  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Authentification requise' });

    if (req.method === 'GET') {
      const profile = await ensureProfile(user);
      if (!profile) return res.status(500).json({ error: 'Profil indisponible' });
      return res.status(200).json(profile);
    }

    if (req.method === 'PUT') {
      const body = req.body || {};
      const payload = {};
      if (body.full_name !== undefined) payload.full_name = String(body.full_name).slice(0, 80);
      if (body.username !== undefined) payload.username = String(body.username).toLowerCase().slice(0, 28);
      if (!Object.keys(payload).length) return res.status(400).json({ error: 'Aucune donnée à mettre à jour' });
      payload.updated_at = new Date().toISOString();
      const { data, error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', user.id)
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    return res.status(405).json({ error: 'Méthode non autorisée' });
  } catch (err) {
    console.error('API profile error:', err);
    return res.status(500).json({ error: err.message || 'Erreur serveur' });
  }
}
