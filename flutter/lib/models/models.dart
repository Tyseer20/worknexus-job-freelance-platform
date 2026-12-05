class UserProfile {
  final String id;
  final String name;
  final String email;
  final String role;
  final String title;
  final String? companyName;
  final String location;
  final String bio;
  final List<String> skills;
  final String? portfolioUrl;
  final String avatarInitials;

  const UserProfile({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    required this.title,
    this.companyName,
    required this.location,
    required this.bio,
    required this.skills,
    this.portfolioUrl,
    required this.avatarInitials,
  });

  factory UserProfile.fromJson(Map<String, dynamic> json) => UserProfile(
        id: json['id'] ?? '',
        name: json['name'] ?? '',
        email: json['email'] ?? '',
        role: json['role'] ?? 'candidate',
        title: json['title'] ?? '',
        companyName: json['companyName'],
        location: json['location'] ?? 'Remote',
        bio: json['bio'] ?? '',
        skills: List<String>.from(json['skills'] ?? []),
        portfolioUrl: json['portfolioUrl'],
        avatarInitials: json['avatarInitials'] ?? 'WN',
      );
}

class JobItem {
  final String id;
  final String title;
  final String department;
  final String workMode;
  final String location;
  final int salaryMin;
  final int salaryMax;
  final String description;
  final List<String> requirements;
  final bool isPartnerBacked;
  final String companyName;
  final String companyCover;
  bool saved;
  bool applied;

  JobItem({
    required this.id,
    required this.title,
    required this.department,
    required this.workMode,
    required this.location,
    required this.salaryMin,
    required this.salaryMax,
    required this.description,
    required this.requirements,
    required this.isPartnerBacked,
    required this.companyName,
    required this.companyCover,
    this.saved = false,
    this.applied = false,
  });

  factory JobItem.fromJson(Map<String, dynamic> json) {
    final comp = (json['company'] as Map<String, dynamic>?) ?? {};
    return JobItem(
      id: json['id'] ?? '',
      title: json['title'] ?? '',
      department: json['department'] ?? 'Engineering',
      workMode: json['workMode'] ?? 'remote',
      location: json['location'] ?? '',
      salaryMin: (json['salaryMin'] as num?)?.toInt() ?? 0,
      salaryMax: (json['salaryMax'] as num?)?.toInt() ?? 0,
      description: json['description'] ?? '',
      requirements: List<String>.from(json['requirements'] ?? []),
      isPartnerBacked: json['isPartnerBacked'] == true,
      companyName: comp['name'] ?? 'Company',
      companyCover: comp['coverImage'] ?? '/images/hero-workspace.jpg',
      saved: json['saved'] == true,
      applied: json['applied'] == true,
    );
  }
}

class FreelanceServiceItem {
  final String id;
  final String title;
  final String category;
  final String tagline;
  final String description;
  final List<String> deliverables;
  final int price;
  final int deliveryDays;
  final double rating;
  final String freelancerName;

  const FreelanceServiceItem({
    required this.id,
    required this.title,
    required this.category,
    required this.tagline,
    required this.description,
    required this.deliverables,
    required this.price,
    required this.deliveryDays,
    required this.rating,
    required this.freelancerName,
  });

  factory FreelanceServiceItem.fromJson(Map<String, dynamic> json) {
    final fl = (json['freelancer'] as Map<String, dynamic>?) ?? {};
    return FreelanceServiceItem(
      id: json['id'] ?? '',
      title: json['title'] ?? '',
      category: json['category'] ?? '',
      tagline: json['tagline'] ?? '',
      description: json['description'] ?? '',
      deliverables: List<String>.from(json['deliverables'] ?? []),
      price: (json['price'] as num?)?.toInt() ?? 0,
      deliveryDays: (json['deliveryDays'] as num?)?.toInt() ?? 7,
      rating: (json['rating'] as num?)?.toDouble() ?? 5.0,
      freelancerName: fl['name'] ?? 'Freelancer',
    );
  }
}

class FreelanceProjectItem {
  final String id;
  final String title;
  final String category;
  final String description;
  final int budgetMin;
  final int budgetMax;
  final int timelineDays;
  final String status;
  final String clientName;
  final int proposalsCount;

  const FreelanceProjectItem({
    required this.id,
    required this.title,
    required this.category,
    required this.description,
    required this.budgetMin,
    required this.budgetMax,
    required this.timelineDays,
    required this.status,
    required this.clientName,
    required this.proposalsCount,
  });

  factory FreelanceProjectItem.fromJson(Map<String, dynamic> json) {
    final props = (json['proposals'] as List?) ?? [];
    return FreelanceProjectItem(
      id: json['id'] ?? '',
      title: json['title'] ?? '',
      category: json['category'] ?? '',
      description: json['description'] ?? '',
      budgetMin: (json['budgetMin'] as num?)?.toInt() ?? 0,
      budgetMax: (json['budgetMax'] as num?)?.toInt() ?? 0,
      timelineDays: (json['timelineDays'] as num?)?.toInt() ?? 14,
      status: json['status'] ?? 'open',
      clientName: json['clientName'] ?? 'Client',
      proposalsCount: props.length,
    );
  }
}

class PartnerItem {
  final String id;
  final String companyName;
  final String arabicLabel;
  final String tier;
  final String industry;
  final String headquarters;
  final String contributionSummary;
  final List<String> coHostedInitiatives;
  final int openRolesCount;

  const PartnerItem({
    required this.id,
    required this.companyName,
    required this.arabicLabel,
    required this.tier,
    required this.industry,
    required this.headquarters,
    required this.contributionSummary,
    required this.coHostedInitiatives,
    required this.openRolesCount,
  });

  factory PartnerItem.fromJson(Map<String, dynamic> json) => PartnerItem(
        id: json['id'] ?? '',
        companyName: json['companyName'] ?? '',
        arabicLabel: json['arabicLabel'] ?? 'شركة مساهمة',
        tier: json['tier'] ?? 'Partner',
        industry: json['industry'] ?? '',
        headquarters: json['headquarters'] ?? '',
        contributionSummary: json['contributionSummary'] ?? '',
        coHostedInitiatives: List<String>.from(json['coHostedInitiatives'] ?? []),
        openRolesCount: (json['openRolesCount'] as num?)?.toInt() ?? 0,
      );
}

class SupporterItem {
  final String id;
  final String supporterName;
  final String? organization;
  final String arabicLabel;
  final String tier;
  final int amount;
  final String message;

  const SupporterItem({
    required this.id,
    required this.supporterName,
    this.organization,
    required this.arabicLabel,
    required this.tier,
    required this.amount,
    required this.message,
  });

  factory SupporterItem.fromJson(Map<String, dynamic> json) => SupporterItem(
        id: json['id'] ?? '',
        supporterName: json['supporterName'] ?? '',
        organization: json['organization'],
        arabicLabel: json['arabicLabel'] ?? 'داعم للموقع',
        tier: json['tier'] ?? 'Community Backer',
        amount: (json['amount'] as num?)?.toInt() ?? 0,
        message: json['message'] ?? '',
      );
}
