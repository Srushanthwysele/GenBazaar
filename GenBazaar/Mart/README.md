# GenBazaar – Frontend Documentation

**Project:** GenBazaar 
**Project Type:** Multi-Vendor Local Business Marketplace  
**Frontend:** React.js + Vite  
**Language:** JavaScript  
**Routing:** React Router DOM  
**Icons:** Lucide React  
**Status:** Initial MVP Development

---

# 1. Project Overview

GenBazaar is a multi-vendor online marketplace that connects customers with local businesses, home-based entrepreneurs, independent sellers and small business owners.

The frontend application provides three main user interfaces:

1. **Customer Module** – Allows customers to discover businesses, browse products, add products to their cart, place orders and track purchases.
2. **Seller Module** – Allows sellers to manage their business profiles, products, inventory and customer orders.
3. **Admin Module** – Allows administrators to manage users, verify sellers, moderate products, manage categories and monitor marketplace activities.

The application is developed using React and Vite with a modular folder structure to support independent development and easy integration.

# 2. Technology Stack6

| Technology | Purpose |
|---|---|
| React.js | Building user interfaces |
| Vite | Frontend development and build tool |
| JavaScript | Application programming |
| HTML5 | Page structure |
| CSS3 | Styling and responsive layouts |
| React Router DOM | Application navigation |
| Axios | Backend API communication |
| Lucide React | Icons |
| Context API | Global state management |

# 3. Main Folder Structure

```text
frontend/
│
├── public/
├── src/
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

## 3.1 public/

Contains static files that can be accessed directly by the browser.

| File / Folder | Responsibility |
|---|---|
| images/ | Static images used by the application |
| logo.svg | GenBazaar logo |
| favicon.ico | Browser tab icon |

Use this folder for static assets that do not need to be imported through JavaScript.

## 3.2 src/

This is the main source-code directory. All React components, pages, services, routes, styles and application logic are maintained here.

# 4. Assets Folder

Location: `src/assets/`

Contains resources used throughout the application.

| Folder | Responsibility |
|---|---|
| images/ | Banners, illustrations and imported images |
| icons/ | Custom icon assets |
| fonts/ | Custom font files |

Keep reusable visual assets here instead of duplicating them across modules.

# 5. Components Folder

Location: `src/components/`

Contains reusable UI components shared across different modules.

## common/

| File | Responsibility |
|---|---|
| Button.jsx | Reusable buttons |
| Input.jsx | Reusable input fields |
| Modal.jsx | Popup modal windows |
| Loader.jsx | Loading indicators |
| SearchBar.jsx | Search input component |
| Pagination.jsx | Page navigation |
| Dropdown.jsx | Reusable dropdown menus |
| EmptyState.jsx | Displays when no data is available |

## navigation/

| File | Responsibility |
|---|---|
| Navbar.jsx | Main website navigation |
| Footer.jsx | Website footer |
| Sidebar.jsx | Reusable sidebar navigation |
| MobileNavigation.jsx | Mobile navigation menu |

## product/

| File | Responsibility |
|---|---|
| ProductCard.jsx | Displays an individual product |
| ProductGrid.jsx | Displays multiple products |
| ProductFilters.jsx | Product filtering interface |
| ProductGallery.jsx | Displays product images |

## business/

| File | Responsibility |
|---|---|
| BusinessCard.jsx | Displays business information |
| BusinessBadge.jsx | Displays business verification status |
| BusinessRating.jsx | Displays business ratings |

**Important:** Shared components should be created here instead of creating duplicate components in Customer, Seller and Admin modules.

# 6. Modules Folder

Location: `src/modules/`

This is the main functional area of GenBazaar.

Each module contains its own pages, components and service files.

## 6.1 Auth Module

Location: `src/modules/auth/`

Responsible for user authentication and account-related interfaces.

### pages/

| File | Responsibility |
|---|---|
| Login.jsx | User login page |
| Register.jsx | New user registration |
| ForgotPassword.jsx | Password recovery page |
| ResetPassword.jsx | Password reset page |

### components/

| File | Responsibility |
|---|---|
| LoginForm.jsx | Login form UI and validation |
| RegisterForm.jsx | Registration form UI and validation |

### authService.js

Handles authentication-related API requests, such as registration, login and retrieving the current user.

## 6.2 Customer Module

Location: `src/modules/customer/`

Responsible for the complete customer shopping experience.

### pages/

| File | Responsibility |
|---|---|
| Home.jsx | Customer homepage |
| Categories.jsx | Displays product categories |
| SearchResults.jsx | Displays searched products |
| ProductDetails.jsx | Individual product information |
| StoreDetails.jsx | Individual business profile and products |
| Cart.jsx | Shopping cart |
| Checkout.jsx | Customer checkout |
| OrderSuccess.jsx | Successful order confirmation |
| MyOrders.jsx | Customer order history |
| OrderDetails.jsx | Individual order information |
| MyReviews.jsx | Customer reviews |
| CustomerProfile.jsx | Customer account information |

### components/

| File | Responsibility |
|---|---|
| CategoryList.jsx | Displays available categories |
| FeaturedProducts.jsx | Displays featured products |
| FeaturedStores.jsx | Displays featured businesses |
| SellerInformation.jsx | Displays seller information |
| CartItem.jsx | Individual cart item |
| AddressForm.jsx | Customer delivery address form |
| DeliverySelector.jsx | Seller delivery or customer pickup selection |
| OrderTimeline.jsx | Displays order progress |
| ReviewForm.jsx | Customer product review form |

### hooks/

| File | Responsibility |
|---|---|
| useProducts.js | Reusable product-related state and logic |
| useOrders.js | Reusable customer order-related logic |

### customerService.js

Handles customer-related backend API requests, including browsing products, cart operations, checkout and customer orders.

## 6.3 Seller Module

Location: `src/modules/seller/`

Responsible for seller business management.

### pages/

| File | Responsibility |
|---|---|
| SellerDashboard.jsx | Seller dashboard overview |
| BusinessProfile.jsx | Seller business profile |
| EditBusinessProfile.jsx | Edit business information |
| Verification.jsx | Seller verification submission |
| MyProducts.jsx | Seller product listing |
| AddProduct.jsx | Add new product |
| EditProduct.jsx | Edit existing product |
| Inventory.jsx | Product stock management |
| MyOrders.jsx | View received orders |
| OrderDetails.jsx | Individual order information |
| Subscription.jsx | Monthly and yearly subscription plans |
| SellerSettings.jsx | Seller account settings |

### components/

| File | Responsibility |
|---|---|
| SellerStats.jsx | Displays seller dashboard statistics |
| BusinessForm.jsx | Business profile form |
| ProductForm.jsx | Product creation and editing form |
| ProductTable.jsx | Seller product table |
| ImageUploader.jsx | Product image upload interface |
| StockManager.jsx | Product stock management |
| VerificationStatus.jsx | Displays verification progress |
| OrderStatusUpdater.jsx | Updates seller order status |

### hooks/

| File | Responsibility |
|---|---|
| useSeller.js | Seller profile and business logic |
| useSellerOrders.js | Seller order-related logic |

### sellerService.js

Handles seller-related API requests, including business management, products, inventory, verification and order processing.

## 6.4 Admin Module

Location: `src/modules/admin/`

Responsible for marketplace administration and management.

### pages/

| File | Responsibility |
|---|---|
| AdminDashboard.jsx | Admin dashboard overview |
| ManageUsers.jsx | View and manage users |
| ManageSellers.jsx | View and manage sellers |
| SellerVerification.jsx | Review seller verification requests |
| ProductModeration.jsx | Approve or moderate products |
| ManageCategories.jsx | Create, update and delete categories |
| ManageOrders.jsx | Monitor marketplace orders |
| Complaints.jsx | View and manage customer complaints |
| SubscriptionManagement.jsx | Manage seller subscription records |

### components/

| File | Responsibility |
|---|---|
| AdminStats.jsx | Admin dashboard statistics |
| UserTable.jsx | User management table |
| SellerTable.jsx | Seller management table |
| VerificationTable.jsx | Seller verification requests |
| ProductApproval.jsx | Product approval interface |
| ComplaintDetails.jsx | Individual complaint information |

### adminService.js

Handles admin-related backend API requests, including seller verification, user management, product moderation, categories and complaints.

# 7. Layouts Folder

Location: `src/layouts/`

Contains the main page layouts for different user roles.

| File | Responsibility |
|---|---|
| MainLayout.jsx | Main public website layout |
| AuthLayout.jsx | Login and registration layout |
| CustomerLayout.jsx | Customer navigation and page structure |
| SellerLayout.jsx | Seller dashboard navigation and structure |
| AdminLayout.jsx | Admin dashboard navigation and structure |

Each layout wraps its respective pages and provides consistent navigation and structure.

# 8. Routes Folder

Location: `src/routes/`

Responsible for application navigation and route protection.

| File | Responsibility |
|---|---|
| AppRoutes.jsx | Defines all application routes |
| ProtectedRoute.jsx | Restricts pages to authenticated users |
| RoleBasedRoute.jsx | Restricts access according to user roles |

Example route groups:

- `/login`
- `/register`
- `/`
- `/products`
- `/customer/orders`
- `/seller/dashboard`
- `/admin/dashboard`

**Important:** Frontend route protection is only for navigation and user experience. Backend APIs must independently enforce authentication and role permissions.

# 9. Services Folder

Location: `src/services/`

Contains shared API communication configuration.

| File | Responsibility |
|---|---|
| api.js | Common API request helpers |
| axiosInstance.js | Configures the Axios instance and interceptors |
| endpoints.js | Centralized API endpoint definitions |

All modules should use the shared Axios configuration when communicating with the backend.

Do not create separate Axios configurations inside individual modules.

# 10. Context Folder

Location: `src/context/`

Contains global application state using React Context API.

| File | Responsibility |
|---|---|
| AuthContext.jsx | Stores authentication and current-user state |
| CartContext.jsx | Manages customer shopping cart state |
| NotificationContext.jsx | Manages application notifications |

Use Context API for state that needs to be shared across multiple components.

Avoid placing every local component state into global context.

# 11. Hooks Folder

Location: `src/hooks/`

Contains reusable custom React hooks shared across modules.

| File | Responsibility |
|---|---|
| useDebounce.js | Delays execution of search or input-related operations |

Module-specific hooks should remain inside their respective modules.

# 12. Utils Folder

Location: `src/utils/`

Contains reusable helper functions.

| File | Responsibility |
|---|---|
| constants.js | Common application constants |
| formatCurrency.js | Formats prices into Indian currency |
| formatDate.js | Formats dates and timestamps |
| validators.js | Common form validation functions |

Utility functions should be reusable and should not contain page-specific UI logic.

# 13. Styles Folder

Location: `src/styles/`

Contains global design and styling files.

| File | Responsibility |
|---|---|
| global.css | Global application styles |
| variables.css | CSS variables, colors and spacing |
| typography.css | Font styles and text hierarchy |
| responsive.css | Shared responsive design rules |

Use consistent design tokens throughout the application.

Module-specific styles should be maintained alongside their respective components or pages.

# 14. Root Application Files

Location: `src/`

| File | Responsibility |
|---|---|
| App.jsx | Root React application component |
| main.jsx | React application entry point |
| index.css | Main stylesheet imported by the entry point |

### App.jsx

Connects the main application structure and route configuration.

### main.jsx

Initializes React, renders the App component and wraps the application with required providers.

### index.css

Imports or defines the initial application-level CSS.

# 15. Root Configuration Files

| File | Responsibility |
|---|---|
| package.json | Dependencies, scripts and project metadata |
| vite.config.js | Vite development and build configuration |
| index.html | Main HTML entry page |
| .env.example | Example environment variable configuration |
| .gitignore | Files and folders excluded from Git |
| README.md | Frontend project documentation |

# 16. Environment Variables

Create a `.env` file in the frontend root directory for local development.

Example:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Use environment variables for configuration instead of hardcoding backend URLs.

Never store secret keys, database credentials or private API credentials in frontend environment variables.

### Customer email verification

The customer OTP adapter is for local UI testing only. During Vite development it displays a clearly labelled test code; it does not send email. Production email verification remains unavailable until the FastAPI backend provides OTP request and verification operations plus customer registration that enforces verified email and mobile number. No API paths are assumed by the frontend. The browser-only demo account store is not production authentication.

### Seller document verification

Seller requirements are centralized in `src/modules/seller/verificationConfig.js`. Seller registration, seller status, and Admin verification use the same in-memory submission records for each running browser session. The development adapter retains document names and metadata only; it does not upload or persist document contents, provide previews, or notify sellers. GST enrolment remains pending until eligibility is reviewed, and food-product publishing checks for an approved FSSAI record.

Production use requires backend-owned requirement validation, authenticated seller/Admin access, private document storage and retrieval, durable review history, seller notifications, GST enrolment eligibility checks, and product-publishing enforcement. No backend endpoint paths are assumed or invented.

### Admin portal and backend requirements

Public Admin registration is disabled. Admin accounts can only be created from a Super Admin invitation; the initial Super Admin must be provisioned through a trusted backend process. The Admin portal uses sample customer, product, order, complaint and review records; seller verification reads the shared seller submission adapter described above. Invitation links expire after 24 hours and are single-use, but are retained only in the current browser session. In Vite development, invite acceptance can use the clearly labelled email OTP UI test adapter; no invitation or OTP email is sent. Mock records, invitation state and audit entries are not persistent.

For local development only, a temporary mock Super Admin login is available on localhost. It is not production authentication, and its credential module is dynamically loaded only in the local development build.

The UI filters Admin navigation and actions by `super_admin`, `verification_admin` and `operations_admin`. These checks are only for user experience. Before production, the FastAPI backend must enforce authentication and role permissions, provision the initial Super Admin, deliver and verify invitation/email OTP messages, persist Admin accounts and audit logs, protect seller documents, and provide authorized APIs for each management action. The frontend does not assume or invent endpoint paths.

# 17. Installation and Execution

### Step 1: Install dependencies

```bash
npm install
```

### Step 2: Start development server

```bash
npm run dev
```

### Step 3: Open the application

```text
http://localhost:5173
```

### Step 4: Create production build

```bash
npm run build
```

### Step 5: Preview production build

```bash
npm run preview
```

# 18. Development Guidelines

All team members must follow these rules.

1. Use functional React components.
2. Use meaningful component and variable names.
3. Keep components small and reusable.
4. Keep business-specific pages inside their respective modules.
5. Keep shared components inside `src/components/`.
6. Keep API communication inside service files.
7. Do not write API calls directly inside JSX.
8. Use React Router for navigation.
9. Use the shared layouts for Customer, Seller and Admin pages.
10. Make every page responsive.
11. Display proper loading, error and empty states.
12. Follow the agreed CSS naming conventions.
13. Do not modify another member's module without coordination.
14. Do not commit `.env` files or sensitive credentials.

# 19. Team Responsibilities

| Team Member | Assigned Frontend Module |
|---|---|
| Member 1 | Customer Module |
| Member 2 | Seller Module |
| Member 3 | Admin Module |
| Member 4 | Authentication, Shared Components, Layouts, Routes and Integration |

All members should coordinate with Member 4 before creating shared components or modifying global files.

# 20. Important MVP Scope

The first GenBazaar release focuses on the following features:

- Customer registration and login.
- Product browsing and search.
- Product details and business profiles.
- Shopping cart and checkout.
- Customer order history.
- Seller registration and business profile.
- Seller verification requests.
- Product and inventory management.
- Seller order management.
- Admin dashboard.
- Seller verification approval.
- Product and category management.
- Order and complaint monitoring.

The following features are planned for future releases:

- Video-based product discovery.
- AI product recommendations.
- Advanced seller analytics.
- Loyalty and referral programmes.
- GenBazaar-managed delivery.
- Advanced promotional campaigns.

These features should not delay the initial MVP.

---

# 21. Final Development Principle

GenBazaar frontend should follow a modular architecture where each module has clear responsibilities and can be developed independently.

**Customer + Seller + Admin + Shared Components = One Integrated GenBazaar Application.**

The objective is to build a clean, responsive, maintainable and scalable frontend that can integrate smoothly with the FastAPI backend and MySQL database.

**Project: GenBazaar – Discover Local. Shop Trusted. Support Small Businesses.**