export interface Product {
  id: string;
  nom: string;
  age: number | null;
  lieu: string;
  pays: string | null;
  categorie: string | null;
  description: string | null;
  langues: string | null;
  disponibilite: string | null;
  contact: string | null;
  image: string | null;
  status: string;
  created_at: string;
}

export interface Ad {
  id: string;
  user_id: string | null;
  title: string;
  text: string | null;
  media_type: string;
  media_url: string | null;
  categorie: string | null;
  lieu: string | null;
  contact: string | null;
  status: string;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  username: string | null;
  role: string;
  created_at: string;
}

export interface Settings {
  [key: string]: string;
}
