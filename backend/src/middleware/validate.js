function validate(schema) {
  return function validationMiddleware(request, _response, next) {
    const result = schema.safeParse(request.body);
    if (!result.success) {
      next(result.error);
      return;
    }
    request.body = result.data;
    next();
  };
}

module.exports = { validate };
