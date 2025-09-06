import jwt from 'jsonwebtoken';
import  Token  from '../models/token-model';

interface TokenPayload {
  id: number;
  email: string;
  role: 'admin' | 'user';
}

class TokenService {
  generateToken(payload: TokenPayload) {
    const accessToken = jwt.sign(payload, process.env.JWT_ACCESS_SECRET!, { expiresIn: '30m' });
    const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET!, { expiresIn: '30d' });
    return { accessToken, refreshToken };
  }

  validateAccessToken(token: string): TokenPayload | null {
    try {
      const userData = jwt.verify(token, process.env.JWT_ACCESS_SECRET!) as TokenPayload;
      return userData;
    } catch (e) {
      return null;
    }
  }

  validateRefreshToken(token: string): TokenPayload | null {
    try {
      const userData = jwt.verify(token, process.env.JWT_REFRESH_SECRET!) as TokenPayload;
      return userData;
    } catch (e) {
      return null;
    }
  }

  async saveToken(userId: number, refreshToken: string) {
    const tokenData = await Token.findOne({ where: { userId } });
    
    if (tokenData) {
      tokenData.refreshToken = refreshToken;
      return tokenData.save();
    }
    
    const token = await Token.create({
        userId, refreshToken,
        id: 0
    });
    return token;
  }

  async removeToken(refreshToken: string) {
    const tokenData = await Token.destroy({ where: { refreshToken } });
    return tokenData;
  }

  async findToken(refreshToken: string) {
    const tokenData = await Token.findOne({ where: { refreshToken } });
    return tokenData;
  }
}

export default new TokenService();