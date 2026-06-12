import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { HttpService } from "@nestjs/axios";
import { firstValueFrom } from "rxjs";

@Injectable()
export class OAuthClientService {
  private readonly tokenUrl: string;
  private readonly clientId: string;
  private readonly clientSecret: string;

  constructor(
    private config: ConfigService,
    private httpService: HttpService,
  ) {
    this.tokenUrl = this.config.get("OAUTH_TOKEN_URL")?.trim();
    this.clientId = this.config.get("OAUTH_CLIENT_ID")?.trim() || "";
    this.clientSecret = this.config.get("OAUTH_CLIENT_SECRET")?.trim() || "";
  }

  /**
   * Exchange authorization code for access token from web system
   */
  async exchangeCodeForToken(
    code: string,
    codeVerifier: string,
    redirectUri: string,
  ) {
    try {
      const payload = new URLSearchParams({
        grant_type: "authorization_code",
        client_id: this.clientId,
        client_secret: this.clientSecret,
        code,
        code_verifier: codeVerifier,
        redirect_uri: redirectUri,
      });

      console.log("Exchanging code for token with upstream OAuth provider...");
      console.log("Token URL:", this.tokenUrl);
      console.log("Client ID:", this.clientId);
      console.log(
        "Client Secret:",
        this.clientSecret ? `${this.clientSecret.slice(0, 4)}***` : "(empty)",
      );
      console.log("Code:", code);
      console.log("Code Verifier:", codeVerifier);
      console.log("Redirect URI:", redirectUri);
      const response = await firstValueFrom(
        this.httpService.post(this.tokenUrl, payload.toString(), {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
        }),
      );

      return response.data;
    } catch (error: any) {
      console.error(
        "OAuth token exchange failed:",
        error.response?.data || error.message,
      );
      throw new UnauthorizedException("Failed to exchange authorization code");
    }
  }

  /**
   * Get user info from web system using access token
   */
  async getUserInfo(accessToken: string) {
    try {
      const userInfoUrl =
        this.config.get("OAUTH_USERINFO_URL") ||
        `${this.config.get("UPSTREAM_API_URL")}/users/me`;

      const response = await firstValueFrom(
        this.httpService.get(userInfoUrl, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      return response.data;
    } catch (error) {
      console.error(
        "Failed to get user info:",
        error.response?.data || error.message,
      );
      throw new UnauthorizedException("Failed to get user info");
    }
  }

  /**
   * Validate access token with web system
   */
  async validateToken(accessToken: string): Promise<boolean> {
    try {
      await this.getUserInfo(accessToken);
      return true;
    } catch {
      return false;
    }
  }
}
