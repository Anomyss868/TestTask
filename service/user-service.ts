import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import User from '../models/user-model';
import mailService from './mail-servie'; 
import tokenService from './token-service';
import { UserDto } from '../dtos/user-dto';
import { ApiError } from '../exceptions/api-error';
import Token from '../models/token-model';

class UserService {
  async registration(fullName: string, dateOfBirth: Date, email: string, password: string) {
    const candidate = await User.findOne({ where: { email } });
    
    if (candidate) {
      throw ApiError.BadRequest(`Пользователь с почтовым адресом ${email} уже существует`);
    }

    const hashPassword = await bcrypt.hash(password, 3);
    const activationLink = uuidv4();

    const user = await User.create({
      fullName,
      dateOfBirth,
      email,
      password: hashPassword,
      activationLink,
      role: 'user',
      isActive: true,
      isActivated: false
    });

    await mailService.sendActivationMail(email, `${process.env.API_URL}/api/activate/${activationLink}`);
    
    const userDto = new UserDto(user);
    const tokens = tokenService.generateToken({ ...userDto });
    await tokenService.saveToken(userDto.id, tokens.refreshToken);
    
    return { ...tokens, user: userDto };
  }

  async activate(activationLink: string) {
    const user = await User.findOne({ where: { activationLink } });
    
    if (!user) {
      throw ApiError.BadRequest('Некорректная ссылка активации');
    }
    
    user.isActivated = true;
    await user.save();
  }

  async login(email: string, password: string) {
    const user = await User.findOne({ where: { email } });
    
    if (!user) {
      throw ApiError.BadRequest('Пользователь с таким email не найден');
    }

    if (!user.isActive) {
      throw ApiError.BadRequest('Пользователь заблокирован');
    }

    const isPassEquals = await bcrypt.compare(password, user.password);
    
    if (!isPassEquals) {
      throw ApiError.BadRequest('Неверный пароль');
    }
    
    const userDto = new UserDto(user);
    const tokens = tokenService.generateToken({ ...userDto });
    await tokenService.saveToken(userDto.id, tokens.refreshToken);
    
    return { ...tokens, user: userDto };
  }

  async logout(refreshToken: string) {
    const token = await tokenService.removeToken(refreshToken);
    return token;
  }

  async refresh(refreshToken: string) {
    if (!refreshToken) {
      throw ApiError.UnauthorizedError();
    }
    
    const userData = tokenService.validateRefreshToken(refreshToken);
    const tokenFromDb = await tokenService.findToken(refreshToken);
    
    if (!userData || !tokenFromDb) {
      throw ApiError.UnauthorizedError();
    }
    
    const user = await User.findByPk(userData.id);
    
    if (!user || !user.isActive) {
      throw ApiError.UnauthorizedError();
    }
    
    const userDto = new UserDto(user);
    const tokens = tokenService.generateToken({ ...userDto });
    await tokenService.saveToken(userDto.id, tokens.refreshToken);
    
    return { ...tokens, user: userDto };
  }

  async getUsers() {
    const users = await User.findAll({
      attributes: { exclude: ['password', 'activationLink'] }
    });
    return users;
  }

  async getUserById(id: number, currentUserId: number, currentUserRole: string) {
    if (currentUserRole !== 'admin' && id !== currentUserId) {
      throw ApiError.Forbidden('Нет доступа к просмотру этого пользователя');
    }

    const user = await User.findByPk(id, {
      attributes: { exclude: ['password', 'activationLink'] }
    });

    if (!user) {
      throw ApiError.BadRequest('Пользователь не найден');
    }

    return user;
  }

  async blockUser(id: number, currentUserId: number, currentUserRole: string) {
    if (currentUserRole !== 'admin' && id !== currentUserId) {
      throw ApiError.Forbidden('Нет прав для блокировки этого пользователя');
    }

    const user = await User.findByPk(id);
    
    if (!user) {
      throw ApiError.BadRequest('Пользователь не найден');
    }

    user.isActive = false;
    await user.save();

    return user;
  }
}

export default new UserService();