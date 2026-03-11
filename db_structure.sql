--
-- PostgreSQL database dump
--

\restrict JAW84aYGElmjncTAhREt7XEBHgFjXGDYgDW9D47hCczZXZuV7ivQXHSP6oFlCHY

-- Dumped from database version 17.9 (Homebrew)
-- Dumped by pg_dump version 17.9 (Homebrew)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: documents; Type: TABLE; Schema: public; Owner: main_user
--

CREATE TABLE public.documents (
    id integer NOT NULL,
    content text,
    embedding public.vector(768),
    source_url text,
    source_title text
);


ALTER TABLE public.documents OWNER TO main_user;

--
-- Name: documents_id_seq; Type: SEQUENCE; Schema: public; Owner: main_user
--

CREATE SEQUENCE public.documents_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.documents_id_seq OWNER TO main_user;

--
-- Name: documents_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: main_user
--

ALTER SEQUENCE public.documents_id_seq OWNED BY public.documents.id;


--
-- Name: documents id; Type: DEFAULT; Schema: public; Owner: main_user
--

ALTER TABLE ONLY public.documents ALTER COLUMN id SET DEFAULT nextval('public.documents_id_seq'::regclass);


--
-- Name: documents documents_pkey; Type: CONSTRAINT; Schema: public; Owner: main_user
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_pkey PRIMARY KEY (id);


--
-- Name: TABLE documents; Type: ACL; Schema: public; Owner: main_user
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.documents TO virtalks;


--
-- Name: SEQUENCE documents_id_seq; Type: ACL; Schema: public; Owner: main_user
--

GRANT SELECT,USAGE ON SEQUENCE public.documents_id_seq TO virtalks;


--
-- PostgreSQL database dump complete
--

\unrestrict JAW84aYGElmjncTAhREt7XEBHgFjXGDYgDW9D47hCczZXZuV7ivQXHSP6oFlCHY