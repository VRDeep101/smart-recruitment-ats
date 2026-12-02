const {
  createInterview,
  rescheduleInterview,
  cancelInterview,
} = require("../services/interviewService");

async function create(request, response) {
  const interview = await createInterview(request.user, request.body);
  response.status(201).json({
    success: true,
    message: "Interview scheduled successfully",
    data: { interview },
  });
}

async function reschedule(request, response) {
  const interview = await rescheduleInterview(
    request.user,
    request.params.interviewId,
    request.body
  );
  response.status(200).json({
    success: true,
    message: "Interview rescheduled successfully",
    data: { interview },
  });
}

async function cancel(request, response) {
  const interview = await cancelInterview(request.user, request.params.interviewId);
  response.status(200).json({
    success: true,
    message: "Interview cancelled successfully",
    data: { interview },
  });
}

module.exports = { create, reschedule, cancel };
