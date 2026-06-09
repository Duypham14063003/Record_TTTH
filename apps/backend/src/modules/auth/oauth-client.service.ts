import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class OAuthClientService {
  private readonly tokenUrl: string;
  private readonly clientId: string;
  private readonly clientSecret: string;

  constructor(
    private config: ConfigService,
    private httpService: HttpService,
  ) {
    this.tokenUrl = this.config.get('OAUTH_TOKEN_URL') ||
                    this.config.get('UPSTREAM_OAUTH_URL')?.replace('/authorize', '/token');
    this.clientId = this.config.get('OAUTH_CLIENT_ID');
    this.clientSecret = this.config.get('OAUTH_CLIENT_SECRET');
  }

  /**
   * Exchange authorization code for access token from web system
   */
  async exchangeCodeForToken(code: string, codeVerifier: string, redirectUri: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(
          this.tokenUrl,
          {
            grant_type: 'authorization_code',
            code,
            redirect_uri: redirectUri,
            client_id: this.clientId,
            client_secret: this.clientSecret,
            code_verifier: codeVerifier,
          },
          {
            headers: {
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      return response.data;
    } catch (error) {
      console.error('OAuth token exchange failed:', error.response?.data || error.message);
      throw new UnauthorizedException('Failed to exchange authorization code');
    }
  }

  /**
   * Get user info from web system using access token
   */
  async getUserInfo(accessToken: string) {
    try {
      const userInfoUrl = this.config.get('OAUTH_USERINFO_URL') ||
                         `${this.config.get('UPSTREAM_API_URL')}/users/me`;

      const response = await firstValueFrom(
        this.httpService.get(userInfoUrl, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      return response.data;
    } catch (error) {
      console.error('Failed to get user info:', error.response?.data || error.message);
      throw new UnauthorizedException('Failed to get user info');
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
