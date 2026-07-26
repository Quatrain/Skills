import { AbstractSkillAdapter, type ToolDefinition, type SkillManifest } from '@quatrain/skills';
import { JellyfinClient, type JellyfinConfig } from './JellyfinClient';
import skillManifest from './manifest.json';

export class JellyfinSkillAdapter extends AbstractSkillAdapter {
   readonly manifest: SkillManifest = skillManifest as SkillManifest;

   protected client: JellyfinClient;

   constructor(config?: Partial<JellyfinConfig>) {
      super();
      const resolvedConfig: JellyfinConfig = {
         url: config?.url || process.env.JELLYFIN_URL || process.env.JELLYFIN_API_URL || 'http://localhost:8096',
         apiKey: config?.apiKey || process.env.JELLYFIN_API_KEY || '',
         username: config?.username || process.env.JELLYFIN_USERNAME || '',
         password: config?.password || process.env.JELLYFIN_PASSWORD || '',
         libraryName: config?.libraryName || process.env.JELLYFIN_LIBRARY_NAME || '',
         parentId: config?.parentId || process.env.JELLYFIN_PARENT_ID || ''
      };
      this.client = new JellyfinClient(resolvedConfig);
   }

   public async testConnection(values: Record<string, any>): Promise<{ success: boolean; message?: string; error?: string }> {
      const testClient = new JellyfinClient({
         url: values.url || process.env.JELLYFIN_URL || process.env.JELLYFIN_API_URL || 'http://localhost:8096',
         apiKey: (values.apiKey && values.apiKey !== '••••••••') ? values.apiKey : process.env.JELLYFIN_API_KEY,
         username: values.username !== undefined ? values.username : process.env.JELLYFIN_USERNAME,
         password: (values.password && values.password !== '••••••••') ? values.password : process.env.JELLYFIN_PASSWORD,
         libraryName: values.libraryName !== undefined ? values.libraryName : process.env.JELLYFIN_LIBRARY_NAME
      });
      const res = await testClient.testConnection();
      if (res.success) {
         return {
            success: true,
            message: `Successfully connected to Jellyfin server "${res.serverName}" (v${res.version})`
         };
      }
      return {
         success: false,
         error: res.error || 'Failed to connect to Jellyfin server'
      };
   }

   public updateConfig(config: Partial<JellyfinConfig>): void {
      const resolvedConfig: JellyfinConfig = {
         url: config.url || process.env.JELLYFIN_URL || process.env.JELLYFIN_API_URL || 'http://localhost:8096',
         apiKey: config.apiKey || process.env.JELLYFIN_API_KEY || '',
         username: config.username || process.env.JELLYFIN_USERNAME || '',
         password: config.password || process.env.JELLYFIN_PASSWORD || '',
         libraryName: config.libraryName || process.env.JELLYFIN_LIBRARY_NAME || '',
         parentId: config.parentId || process.env.JELLYFIN_PARENT_ID || ''
      };
      this.client = new JellyfinClient(resolvedConfig);
   }

   public getClient(): JellyfinClient {
      return this.client;
   }

   public getTools(): ToolDefinition[] {
      return [
         {
            name: 'jellyfin_search_music',
            description: 'Search for artists, albums, or tracks in your Jellyfin music library.',
            parameters: {
               query: { type: 'string', description: 'Artist name, album title, or track query to search for', required: true },
               type: { type: 'string', description: 'Media item type filter: MusicArtist, MusicAlbum, Audio, or all', required: false }
            }
         },
         {
            name: 'jellyfin_get_artist_details',
            description: 'Fetch detailed information and discography for an artist on Jellyfin.',
            parameters: {
               artistName: { type: 'string', description: 'Name of the artist', required: true }
            }
         },
         {
            name: 'jellyfin_get_playlists',
            description: 'List music playlists from your Jellyfin account.',
            parameters: {}
         }
      ];
   }

   public async execute(toolName: string, params: any): Promise<any> {
      switch (toolName) {
         case 'jellyfin_search_music': {
            const types = params.type && params.type !== 'all' ? [params.type] : ['MusicArtist', 'MusicAlbum', 'Audio'];
            return await this.client.searchMusic(params.query, types);
         }

         case 'jellyfin_get_artist_details': {
            return await this.client.getArtistDetails(params.artistName);
         }

         case 'jellyfin_get_playlists': {
            return await this.client.getPlaylists();
         }

         default:
            throw new Error(`Tool '${toolName}' not supported by JellyfinSkillAdapter`);
      }
   }
}
