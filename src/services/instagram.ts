import axios, { AxiosInstance } from "axios";

const GRAPH_API_BASE = "https://graph.facebook.com/v21.0";

export class InstagramService {
  client: AxiosInstance;
  private accessToken: string;

  constructor(accessToken: string) {
    this.accessToken = accessToken;
    this.client = axios.create({
      baseURL: GRAPH_API_BASE,
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  }

  /**
   * Exchange a short-lived code for a long-lived access token.
   */
  static async exchangeCodeForToken(
    code: string,
    clientId: string,
    clientSecret: string,
    redirectUri: string
  ) {
    // Step 1: Get short-lived token
    const tokenRes = await axios.get(`${GRAPH_API_BASE}/oauth/access_token`, {
      params: {
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        code,
      },
    });
    const shortLivedToken = tokenRes.data.access_token;

    // Step 2: Exchange for long-lived token (60 days)
    const longLivedRes = await axios.get(
      `${GRAPH_API_BASE}/oauth/access_token`,
      {
        params: {
          grant_type: "fb_exchange_token",
          client_id: clientId,
          client_secret: clientSecret,
          fb_exchange_token: shortLivedToken,
        },
      }
    );
    return longLivedRes.data;
  }

  /**
   * Get the Instagram Business/Creator account ID linked to the user.
   */
  async getInstagramAccount() {
    // Get user's pages first
    const pagesRes = await this.client.get("/me/accounts", {
      params: { fields: "id,name,access_token,instagram_business_account" },
    });

    const pages = pagesRes.data.data;
    if (!pages || pages.length === 0) {
      throw new Error("No Facebook pages found. You need a Facebook Page connected to Instagram.");
    }

    // Find the page that has an Instagram business account
    for (const page of pages) {
      const igAccount = page.instagram_business_account;
      if (igAccount) {
        // Get Instagram account details using page access token
        const igService = new InstagramService(page.access_token);
        const igRes = await igService.client.get(`/${igAccount.id}`, {
          params: { fields: "id,username,profile_picture_url,biography" },
        });
        return {
          ...igRes.data,
          pageId: page.id,
          pageName: page.name,
          pageAccessToken: page.access_token,
        };
      }
    }

    throw new Error("No Instagram Business/Creator account found on your pages.");
  }

  /**
   * Get media container status (check if video finished processing).
   */
  async getContainerStatus(containerId: string) {
    const res = await this.client.get(`/${containerId}`, {
      params: { fields: "status_code,status" },
    });
    return res.data;
  }

  /**
   * Publish a scheduled media container.
   */
  async publishContainer(containerId: string) {
    const res = await this.client.post(`/${this.getIgUserId()}/media_publish`, {
      creation_id: containerId,
    });
    return res.data;
  }

  private async getIgUserId(): Promise<string> {
    const res = await this.client.get("/me", {
      params: { fields: "id" },
    });
    return res.data.id;
  }
}

/**
 * Build the Instagram OAuth login URL.
 */
export function buildInstagramAuthUrl(
  clientId: string,
  redirectUri: string,
  state: string
): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "instagram_business_management,instagram_content_publish,pages_show_list,pages_read_engagement",
    response_type: "code",
    state,
  });
  return `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`;
}