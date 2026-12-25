class ApiResponse<Payload> {
  declare statusCode: number;
  declare success: boolean;
  declare message: string;
  declare data: Payload;

  constructor(statusCode: number, data: Payload, message = "Success") {
    this.statusCode = statusCode;
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
  }
}

export default ApiResponse;
