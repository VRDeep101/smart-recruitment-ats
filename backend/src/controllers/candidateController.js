const { replaceResume } = require("../services/resumeService");

async function uploadResume(request, response) {
  const resume = await replaceResume(request.user.id, request.file);
  response.status(200).json({
    success: true,
    message: "Resume uploaded successfully",
    data: { resume },
  });
}

module.exports = { uploadResume };
