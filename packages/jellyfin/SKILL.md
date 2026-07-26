---
name: jellyfin
description: "Search media, music, artists, albums, and playlists on your Jellyfin media server."
---

# Jellyfin Skill (`@quatrain/skills-jellyfin`)

Integrates Jellyfin media server capabilities into Quatrain Agents and Modaka local-first apps.

## Features
- **jellyfin_search_music**: Search artists, albums, or tracks in your music library.
- **jellyfin_get_artist_details**: Fetch detailed discography for any music artist.
- **jellyfin_get_playlists**: Retrieve user music playlists.

## Environment Variables
- `JELLYFIN_URL` or `JELLYFIN_API_URL`: Server endpoint (e.g. `http://localhost:8096`)
- `JELLYFIN_API_KEY`: Server API Key (Recommended for direct auth)
- `JELLYFIN_USERNAME`: Account username
- `JELLYFIN_PASSWORD`: Account password
- `JELLYFIN_LIBRARY_NAME`: Target media library filter (e.g. `Music`)
