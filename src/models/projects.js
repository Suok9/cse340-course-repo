import db from './db.js';

const getAllProjects = async () => {
    const result = await db.query(`
        SELECT
            service_project.project_id,
            service_project.title,
            service_project.description,
            service_project.location,
            service_project.date,
            organization.name AS organization_name
        FROM service_project
        JOIN organization
        ON service_project.organization_id =
           organization.organization_id
        ORDER BY service_project.date;
    `);

    return result.rows;
};

const getProjectsByOrganizationId = async (organizationId) => {
      const query = `
        SELECT
          project_id,
          organization_id,
          title,
          description,
          location,
          date
        FROM service_project
        WHERE organization_id = $1
        ORDER BY date;
      `;
      
      const queryParams = [organizationId];
      const result = await db.query(query, queryParams);

      return result.rows;
};

const getProjectsByCategoryId = async (categoryId) => {
    const query = `
        SELECT service_project.project_id, service_project.title
        FROM service_project
        JOIN service_project_category
            ON service_project.project_id =
               service_project_category.project_id
        WHERE service_project_category.category_id = $1
        ORDER BY service_project.title;
    `;
    const result = await db.query(query, [categoryId]);

    return result.rows;
};

const getUpcomingProjects = async (number_of_projects) => {
    const query = `
        SELECT
            service_project.project_id,
            service_project.title,
            service_project.description,
            service_project.date,
            service_project.location,
            service_project.organization_id,
            organization.name AS organization_name
        FROM service_project
        JOIN organization
            ON service_project.organization_id =
               organization.organization_id
        WHERE service_project.date >= CURRENT_DATE
        ORDER BY service_project.date ASC
        LIMIT $1;
    `;

    const result = await db.query(query, [number_of_projects]);
    return result.rows;
};

const getProjectDetails = async (id) => {
    const query = `
        SELECT
            service_project.project_id,
            service_project.title,
            service_project.description,
            service_project.date,
            service_project.location,
            service_project.organization_id,
            organization.name AS organization_name
        FROM service_project
        JOIN organization
            ON service_project.organization_id =
               organization.organization_id
        WHERE service_project.project_id = $1;
    `;

    const result = await db.query(query, [id]);
    return result.rows.length > 0 ? result.rows[0] : null;
};

const addVolunteerToProject = async (userId, projectId) => {
    await db.query(`
        INSERT INTO service_project_volunteer (user_id, project_id)
        VALUES ($1, $2)
        ON CONFLICT (project_id, user_id) DO NOTHING;
    `, [userId, projectId]);
};

const removeVolunteerFromProject = async (userId, projectId) => {
    await db.query(`
        DELETE FROM service_project_volunteer
        WHERE user_id = $1 AND project_id = $2;
    `, [userId, projectId]);
};

const getVolunteerProjects = async (userId) => {
    const result = await db.query(`
        SELECT
            service_project.project_id,
            service_project.title,
            service_project.description,
            service_project.location,
            service_project.date,
            organization.name AS organization_name
        FROM service_project_volunteer
        JOIN service_project
            ON service_project_volunteer.project_id = service_project.project_id
        JOIN organization
            ON service_project.organization_id = organization.organization_id
        WHERE service_project_volunteer.user_id = $1
        ORDER BY service_project.date, service_project.title;
    `, [userId]);

    return result.rows;
};

const isUserVolunteering = async (userId, projectId) => {
    const result = await db.query(`
        SELECT 1
        FROM service_project_volunteer
        WHERE user_id = $1 AND project_id = $2;
    `, [userId, projectId]);

    return result.rows.length > 0;
};

const createProject = async (title, description, location, date, organizationId) => {
    const query = `
      INSERT INTO service_project (title, description, location, date, organization_id)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING project_id;
    `;

    const queryParams = [title, description, location, date, organizationId];
    const result = await db.query(query, queryParams);

    if (result.rows.length === 0) {
        throw new Error('Failed to create project');
    }

    if (process.env.ENABLE_SQL_LOGGING === 'true') {
        console.log('Created new project with ID:', result.rows[0].project_id);
    }

    return result.rows[0].project_id;
}

const updateProject = async (projectId, title, description, location, date, organizationId) => {
    const query = `
        UPDATE service_project
        SET title = $1, description = $2, location = $3, date = $4,
            organization_id = $5
        WHERE project_id = $6
        RETURNING project_id;
    `;

    const queryParams = [title, description, location, date, organizationId, projectId];
    const result = await db.query(query, queryParams);

    if (result.rows.length === 0) {
        throw new Error('Project not found');
    }

    if (process.env.ENABLE_SQL_LOGGING === 'true') {
        console.log('Updated project with ID:', projectId);
    }

    return result.rows[0].project_id;
};

export {
    getAllProjects,
    createProject,
    updateProject,
    getProjectsByOrganizationId,
    getProjectsByCategoryId,
    getUpcomingProjects,
    getProjectDetails,
    addVolunteerToProject,
    removeVolunteerFromProject,
    getVolunteerProjects,
    isUserVolunteering,
};
