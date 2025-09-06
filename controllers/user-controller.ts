import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import userService from '../service/user-service';
import { ApiError } from '../exceptions/api-error';

interface AuthRequest extends Request {
  user?: any;
}

class UserController {
  async registration(req: Request, res: Response, next: NextFunction) {
    try {
      const errors = validationResult(req);
      
      if (!errors.isEmpty()) {
        return next(ApiError.BadRequest('Ошибка при валидации', errors.array()));
      }

      const { fullName, dateOfBirth, email, password } = req.body;
      const userData = await userService.registration(fullName, new Date(dateOfBirth), email, password);
      
      res.cookie('refreshToken', userData.refreshToken, {
        maxAge: 30 * 24 * 60 * 60 * 1000,
        httpOnly: true
      });
      
      return res.json(userData);
    } catch (e) {
      next(e);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      const userData = await userService.login(email, password);
      
      res.cookie('refreshToken', userData.refreshToken, {
        maxAge: 30 * 24 * 60 * 60 * 1000,
        httpOnly: true
      });
      
      return res.json(userData);
    } catch (e) {
      next(e);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.cookies as { refreshToken: string };
      const token = await userService.logout(refreshToken);
      res.clearCookie('refreshToken');
      return res.json(token);
    } catch (e) {
      next(e);
    }
  }

  async activate(req: Request, res: Response, next: NextFunction) {
    try {
      const activationLink = req.params.link;
      await userService.activate(activationLink);
      return res.redirect(process.env.CLIENT_URL!);
    } catch (e) {
      next(e);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.cookies as { refreshToken: string };
      const userData = await userService.refresh(refreshToken);
      
      res.cookie('refreshToken', userData.refreshToken, {
        maxAge: 30 * 24 * 60 * 60 * 1000,
        httpOnly: true
      });
      
      return res.json(userData);
    } catch (e) {
      next(e);
    }
  }

  async getUsers(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (req.user.role !== 'admin') {
        return next(ApiError.Forbidden('Только администратор может просматривать список пользователей'));
      }

      const users = await userService.getUsers();
      return res.json(users);
    } catch (e) {
      next(e);
    }
  }

  async getUserById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const user = await userService.getUserById(
        parseInt(id),
        req.user.id,
        req.user.role
      );
      return res.json(user);
    } catch (e) {
      next(e);
    }
  }

  async blockUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const user = await userService.blockUser(
        parseInt(id),
        req.user.id,
        req.user.role
      );
      return res.json(user);
    } catch (e) {
      next(e);
    }
  }
}

export default new UserController();