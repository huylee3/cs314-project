import { Router } from "express";

// Temporary demo data used for frontend development and testing
// TODO: Replace demo data with database operations
import { demoMembers } from "../../data/demo-members.js";
import { demoServices } from "../../data/demo-services.js";
import { demoProviders } from "../../data/demo-providers.js";
import { demoServiceRecords } from "../../data/demo-service-records.js";


const router = Router();

// Display the Provider dashboard
router.get("/", (req, res) => {
    res.render("provider/dashboard");
});

// Display the member validation page
router.get("/validate", (req, res) => {
    res.render("provider/validate", { validationStatus: null, member: null });
});

// Process member validation
// TODO: Retrieve member information and membership status from the database
router.post("/validate", (req, res) => {
    const memberNumber = req.body.memberNumber;
    const member = demoMembers.find((currentMember) => currentMember.id === memberNumber);

    let validationStatus = "Not Found";

    if (member) {
        validationStatus = member.status;
    }

    res.render("provider/validate", { validationStatus, member });
});

// Display the Record Services page
// TODO: Use the logged-in provider instead of the demo provider list
router.get("/services", (req, res) => {
    res.render("provider/services", {
        providers: demoProviders
    });
});

// Process Record Services form submission
// TODO: Retrieve member, provider, and service information from the database
// TODO: Validate the submitted service date
router.post("/services", (req, res) => {
    const { providerId, memberNumber, serviceDate, serviceCode, comments } = req.body;

    const member = demoMembers.find((currentMember) => currentMember.id === memberNumber);

    const service = demoServices.find((currentService) => currentService.code === serviceCode);

    const provider = demoProviders.find((currentProvider) => currentProvider.id === providerId);

    let errorMessage = null;

    if (!provider) {
        errorMessage = "Invalid provider.";
    } else if (!member) {
        errorMessage = "Member not found.";
    } else if (member.status !== "Active") {
        errorMessage = "Member is not active.";
    } else if (!service) {
        errorMessage = "Invalid service code.";
    }

    if (errorMessage) {
        return res.render("provider/services", {
            errorMessage,
            providers: demoProviders
        });
    }

    res.render("provider/services", {
        errorMessage: null,
        providers: demoProviders,
        provider,
        providerId,
        member,
        service,
        serviceDate,
        comments
    });
});

// Save a confirmed healthcare service
// TODO: Validate the submitted information using the database
router.post("/services/confirm", (req, res) => {
    const { providerId, memberNumber, serviceDate, serviceCode, comments } = req.body;

    const provider = demoProviders.find(
        (currentProvider) => currentProvider.id === providerId
    );

    const member = demoMembers.find(
        (currentMember) => currentMember.id === memberNumber
    );

    const service = demoServices.find(
        (currentService) => currentService.code === serviceCode
    );

    if (!provider || !member || member.status !== "Active" || !service) {
        return res.status(400).render("provider/services", {
            providers: demoProviders,
            errorMessage: "Unable to record service. Please verify the information."
        });
    }

    const newRecord = {
        id: `record-${Date.now()}`,
        memberId: member.id,
        providerId: provider.id,
        providerName: provider.name,
        memberName: member.name,
        serviceCode: service.code,
        serviceName: service.name,
        serviceDate,
        receivedAt: new Date().toISOString(),
        feeCents: service.feeCents,
        comments: comments || ""
    };

    // TODO: Insert the service record into the database instead of the demo array
    demoServiceRecords.push(newRecord);

    res.render("provider/services", {
        providers: demoProviders,
        successMessage: "Service recorded successfully.",
        savedRecord: newRecord
    });
});

// Display and search the Provider Directory
// TODO: Retrieve available services from the database
router.get("/directory", (req, res) => {
    const search = (req.query.search || "").trim().toLowerCase();

    const services = demoServices.filter((service) =>
        service.name.toLowerCase().includes(search) ||
        service.code.includes(search)
    ).sort((firstService, secondService) =>
        firstService.name.localeCompare(secondService.name)
    );

    res.render("provider/directory", { services, search });
});

// Download the Provider Directory
// TODO: Retrieve available services from the database
router.get("/directory/download", (req, res) => {
    const services = [...demoServices].sort((firstService, secondService) =>
        firstService.name.localeCompare(secondService.name)
    );

    const rows = services.map((service) =>
        `"${service.name.replace(/"/g, '""')}",${service.code},${(service.feeCents / 100).toFixed(2)}`
    );

    const csv = ["Service Name,Service Code,Fee", ...rows].join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", 'attachment; filename="provider-directory.csv"');

    res.send(csv);
});

export default router;