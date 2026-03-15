// User model placeholder
export enum Role {
  TEACHER = 'TEACHER',
  PARENT = 'PARENT'
}

export interface User {
  id: string;
  username: string;
  fullName: string;
  email: string;
  role: Role;
}
