import { User } from "@thunderid/express";

export interface UserResponse extends User {
    sub: string
}