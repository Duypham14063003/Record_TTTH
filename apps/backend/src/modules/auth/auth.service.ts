import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../common/prisma/prisma.service";
import { OAuthClientService } from "./oauth-client.service";
import * as bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid";
import { createHash } from "crypto";

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private config: ConfigService,
    private oauthClient: OAuthClientService,
  ) {}

  /**
   * Start OAuth flow for desktop app
   * Returns authorization URL with PKCE challenge
   */
  async startDesktopAuth(deviceId: string) {
    const state = uuidv4();
    const codeVerifier = this.generateCodeVerifier();
    const codeChallenge = this.generateCodeChallenge(codeVerifier);

    // Store state and code verifier temporarily (in-memory or Redis)
    // For now, return them to be validated later
    const authorizationUrl = this.buildAuthorizationUrl(state, codeChallenge);

    return {
      authorizationUrl,
      state,
      codeVerifier, // Store this securely on desktop
      deviceId,
    };
  }

  /**
   * Exchange authorization code for tokens
   */
  async exchangeCode(
    code: string,
    state: string,
    codeVerifier: string,
    deviceId: string,
  ) {
    // TODO: Validate state matches (store in Redis/DB temporarily)
    console.log("Exchanging code for token...");
    const normalizedRedirectUri = "teacherrecorder://auth/callback";
    // Exchange code with upstream OAuth provider
    const oauthTokens = await this.oauthClient.exchangeCodeForToken(
      code,
      codeVerifier,
      normalizedRedirectUri,
    );

    // Get teacher info from web system
    const userInfo = await this.oauthClient.getUserInfo(
      oauthTokens.access_token,
    );

    console.log("User info from OAuth provider:", userInfo);

    const rawTeacherId =
      userInfo?.user?.id ??
      userInfo?.id ??
      userInfo?.teacherId ??
      userInfo?.sub;

    console.log("Extracted teacher ID:", rawTeacherId);

    if (
      rawTeacherId === undefined ||
      rawTeacherId === null ||
      rawTeacherId === ""
    ) {
      throw new UnauthorizedException(
        "Failed to get teacher ID from user info",
      );
    }

    const teacherId = String(rawTeacherId);

    // Create desktop session
    const refreshToken = this.generateRefreshToken();
    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);

    const session = await this.prisma.desktopSession.create({
      data: {
        teacherId,
        deviceId,
        upstreamAccessToken: oauthTokens.access_token,
        refreshTokenHash,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      },
    });

    const accessToken = this.generateAccessToken(teacherId, session.id);

    return {
      accessToken,
      refreshToken,
      expiresAt: session.expiresAt,
      teacherId,
      teacherInfo: {
        id: userInfo.user.id,
        name: userInfo.user.name || userInfo.user.fullName,
        email: userInfo.user.email,
      },
    };
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshToken(refreshToken: string, deviceId: string) {
    const sessions = await this.prisma.desktopSession.findMany({
      where: {
        deviceId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    let validSession = null;
    for (const session of sessions) {
      const isValid = await bcrypt.compare(
        refreshToken,
        session.refreshTokenHash,
      );
      if (isValid) {
        validSession = session;
        break;
      }
    }

    if (!validSession) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    const accessToken = this.generateAccessToken(
      validSession.teacherId,
      validSession.id,
    );

    return {
      accessToken,
      expiresIn: 900, // 15 minutes
    };
  }

  /**
   * Logout - revoke session
   */
  async logout(sessionId: string) {
    await this.prisma.desktopSession.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });

    return { success: true };
  }

  // Helper methods
  private generateAccessToken(teacherId: string, sessionId: string): string {
    return this.jwtService.sign({
      sub: teacherId,
      sessionId,
      type: "desktop",
    });
  }

  private generateRefreshToken(): string {
    return uuidv4() + uuidv4(); // Simple random token
  }

  private generateCodeVerifier(): string {
    return uuidv4() + uuidv4();
  }

  private generateCodeChallenge(verifier: string): string {
    return createHash("sha256").update(verifier).digest("base64url");
  }

  private buildAuthorizationUrl(state: string, codeChallenge: string): string {
    const upstreamAuthUrl = this.config.get("UPSTREAM_OAUTH_URL");
    const clientId = this.config.get("OAUTH_CLIENT_ID");
    const redirectUri = "teacherrecorder://auth/callback";

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      state: state,
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
      response_type: "code",
    });

    return `${upstreamAuthUrl}?${params.toString()}`;
  }

  private normalizeDesktopRedirectUri(redirectUri?: string): string {
    const fallbackRedirectUri = "teacherrecorder://auth/callback";

    if (!redirectUri) {
      return fallbackRedirectUri;
    }

    try {
      const parsedUri = new URL(redirectUri);
      const pathname = parsedUri.pathname || parsedUri.hostname || "/callback";

      return `teacherrecorder://auth${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
    } catch {
      return fallbackRedirectUri;
    }
  }
}
