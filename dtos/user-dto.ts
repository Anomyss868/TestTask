// user-dto.ts
export class UserDto {
  email: string;
  id: number;
  isActivated: boolean;
  role: 'user' | 'admin'; 

  constructor(model: any) {
    this.email = model.email;
    this.id = model.id;
    this.isActivated = model.isActivated;
    this.role = model.role as 'user' | 'admin'; 
  }
}