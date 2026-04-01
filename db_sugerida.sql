CREATE TABLE public.documents (
    id SERIAL PRIMARY KEY,
    content TEXT NOT NULL,
    embedding vector(768),
    metadata JSONB,
    checksum TEXT UNIQUE, -- Evita duplicados automáticos
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índice de búsqueda semántica (HNSW)
CREATE INDEX idx_documents_embedding_hnsw 
ON public.documents USING hnsw (embedding vector_cosine_ops);

-- Índice para búsquedas rápidas dentro del JSON de metadatos
CREATE INDEX idx_documents_metadata ON public.documents USING gin (metadata);