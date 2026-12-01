const { registerUser, loginUser } = require("../services/authService");

async function register(request, response) {
  const user = await registerUser(request.body);
  response.status(201).json({
    success: true,
    message: "Registration successful",
    data: { user },
  });
}

async function login(request, response) {
  const result = await loginUser(request.body);
  response.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
}

async function me(request, response) {
  response.status(200).json({
    success: true,
    message: "Authenticated user",
    data: { user: request.user },
  });
}

module.exports = { register, login, me };
