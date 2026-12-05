const applicationService = require("../services/applicationService");

async function moveStage(request, response) {
  const application = await applicationService.moveApplicationStage(
    request.user,
    request.params.applicationId,
    request.body.status
  );
  response.status(200).json({
    success: true,
    message: "Application stage updated successfully",
    data: { application },
  });
}

async function issueOffer(request, response) {
  const application = await applicationService.issueOffer(
    request.user,
    request.params.applicationId
  );
  response.status(200).json({
    success: true,
    message: "Offer issued successfully",
    data: { application },
  });
}

async function acceptOffer(request, response) {
  const application = await applicationService.respondToOffer(
    request.user,
    request.params.applicationId,
    "ACCEPTED"
  );
  response.status(200).json({
    success: true,
    message: "Offer accepted successfully",
    data: { application },
  });
}

async function declineOffer(request, response) {
  const application = await applicationService.respondToOffer(
    request.user,
    request.params.applicationId,
    "DECLINED"
  );
  response.status(200).json({
    success: true,
    message: "Offer declined successfully",
    data: { application },
  });
}

module.exports = { moveStage, issueOffer, acceptOffer, declineOffer };
