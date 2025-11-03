document.addEventListener("DOMContentLoaded", function () {
  feather.replace();

  if (window.lucide) {
    lucide.createIcons();
  } else {
    console.error("Lucide not loaded yet");
  }

  fetchEmployees();
  fetchNews();
  fetchAttendanceRecords();
  fetchLeaveRecords();
  getSalaryDash();
});

    const token = localStorage.getItem("Token");

    //welcome message 
    const welcomeEle = document.getElementById("welcomeMsg");
    const welcomeMsg = welcomeEle.textContent;
    let msg = welcomeMsg + "admin";
    welcomeEle.textContent=msg;

    function isTokenExpired(token) {
        try {
          const payloadBase64 = token.split('.')[1];
          const decodedJson = atob(payloadBase64);
          const decoded = JSON.parse(decodedJson);

          if (!decoded.exp) return false;

          const now = Math.floor(Date.now() / 1000);
          return decoded.exp < now;
        } catch (e) {
          console.error("Invalid token format", e);
          return true; 
        }
    }

    if (isTokenExpired(token)) {
    logout();
    }

    function logout()
    {
      localStorage.removeItem("Token");
      localStorage.removeItem("Role");
      localStorage.removeItem("Email");
      showToast('You have been logged out.', 'red');
      window.location.href="login.html";
    }

    // Attendance Chart
    const ctx = document.getElementById('attendanceChart').getContext('2d');

    new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        datasets: [{
          label: 'Present',
          data: [85, 90, 88, 92, 94, 76],
          fill: true,
          tension: 0.4,
          backgroundColor: 'rgba(59, 130, 246, 0.1)', // Tailwind blue-500 @ 10%
          borderColor: 'rgba(59, 130, 246, 1)',
          pointBackgroundColor: 'rgba(59, 130, 246, 1)',
          pointBorderColor: '#fff',
          pointHoverRadius: 6,
          pointRadius: 4,
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: 20
        },
        plugins: {
          legend: {
            display: true,
            labels: {
              color: '#374151', // Tailwind gray-700
              font: {
                weight: '500'
              }
            },
            position: 'bottom'
          },
          tooltip: {
            backgroundColor: '#1f2937', // Tailwind gray-800
            titleColor: '#fff',
            bodyColor: '#d1d5db',
            borderColor: '#4b5563',
            borderWidth: 1
          }
        },
        scales: {
          x: {
            ticks: {
              color: '#6b7280', // gray-500
              font: {
                weight: '500'
              }
            },
            grid: {
              display: false
            }
          },
          y: {
            ticks: {
              color: '#6b7280'
            },
            grid: {
              color: '#e5e7eb' // gray-200
            }
          }
        }
      }
    });


    //Employee Section

    let employees = [];

    async function fetchEmployees()
    {

      try{

      const response = await fetch("http://localhost:8080/admin/getEmployees",
        {
          headers: { 
            "Authorization": `Bearer ${token}`
          },
        });

      if(!response.ok)
      {
        throw new Error("Failed to fetch employee detail");
      }

      const employeeData = await response.json();
      employees = employeeData;
    }
    catch(error)
    {
      console.log(error.message);
    }

    }

    let currentPage = 1;
    const itemsPerPage = 10;

    // Sidebar nav handling
    const sectionMap = {
      dashboardLink: ['statsCards', 'attendanceChartSection', 'recentActivitySection'],
      viewEmployees: ['employeesSection'],
      addEmployeeBtn: ['addEmployeeForm'],
      attendanceLink: ['attendanceSection'],
      leaveApprovalLink: ['leaveApprovalSection'],
      salaryLink: ['salarySection'],
      newsLink: ['newsSection'],
      about: ['aboutSection']
    };

    function showDashboard() {
      hideAllSections();
      setActiveSidebar('dashboardLink');
      sectionMap['dashboardLink'].forEach(sectionId => {
        const section = document.getElementById(sectionId);
        if (section) section.classList.remove('hidden');
      });
    }

    // Handle navigation clicks
    Object.keys(sectionMap).forEach(navId => {
      const navLink = document.getElementById(navId);
      if (navLink) {
        navLink.addEventListener('click', e => {
          e.preventDefault();
          hideAllSections();
          setActiveSidebar(navId);
          sectionMap[navId].forEach(sectionId => {
            const section = document.getElementById(sectionId);
            if (section) section.classList.remove('hidden');
          });
          if (navId === 'viewEmployees') populateEmployees();
          if (navId === 'attendanceLink') renderAttendanceTable();
          if (navId === 'leaveApprovalLink') renderLeaveTable();
        });
      }
    });

    // Hide all main sections
    function hideAllSections() {
      document.querySelectorAll('main section').forEach(section => {
        section.classList.add('hidden');
      });
    }

    // Set active sidebar styling
    function setActiveSidebar(activeId) {
      document.querySelectorAll('.sidebar-link').forEach(link => {
        link.classList.remove('text-blue-600', 'font-semibold', 'bg-blue-100');
      });
      const activeLink = document.getElementById(activeId);
      if (activeLink) {
        activeLink.classList.add('text-blue-600', 'font-semibold', 'bg-blue-100');
      }
    }

    // Optional: Call showDashboard() on initial load if needed
    showDashboard();

    // Render employees table with pagination
    function populateEmployees() {
      const searchTerm = document.getElementById('employeeSearch').value.toLowerCase();
      const tbody = document.getElementById('employeeTableBody');
      const filtered = employees.filter(emp =>
        emp.name.toLowerCase().includes(searchTerm) ||
        emp.email.toLowerCase().includes(searchTerm)
      );

      const totalPages = Math.ceil(filtered.length / itemsPerPage);
      if (currentPage > totalPages) currentPage = totalPages || 1;

      const start = (currentPage - 1) * itemsPerPage;
      const pageData = filtered.slice(start, start + itemsPerPage);

      tbody.innerHTML = '';
      pageData.forEach(emp => {
        const row = document.createElement('tr');
        row.innerHTML = `
      <td class="px-4 py-2">${emp.id}</td>
      <td class="px-4 py-2">${emp.name}</td>
      <td class="px-4 py-2">${emp.email}</td>
      <td class="px-4 py-2">${emp.phone}</td>
      <td class="px-4 py-2">${emp.department}</td>
      <td class="px-4 py-2">${emp.joinDate}</td>
      <td class="px-4 py-2 space-x-2">
        <button onclick="editEmployee(${emp.id})" class="text-blue-600 hover:underline text-sm">Edit</button>
        <button onclick="deleteEmployee(${emp.id})" class="text-red-600 hover:underline text-sm">Delete</button>
      </td>
    `;
        tbody.appendChild(row);
      });

      document.getElementById('pageInfo').textContent = `Page ${currentPage} of ${totalPages || 1}`;
      document.getElementById('prevPage').disabled = currentPage === 1;
      document.getElementById('nextPage').disabled = currentPage === totalPages || totalPages === 0;
    }

    // Event listeners
    document.getElementById('employeeSearch').addEventListener('input', () => {
      currentPage = 1;
      populateEmployees();
    });

    document.getElementById('prevPage').addEventListener('click', () => {
      if (currentPage > 1) {
        currentPage--;
        populateEmployees();
      }
    });

    document.getElementById('nextPage').addEventListener('click', () => {
      currentPage++;
      populateEmployees();
    });

    // Toast utility
    function showToast(message, color = 'green') {
      const toast = document.getElementById('toast');
      toast.textContent = message;
      toast.className = `fixed bottom-4 right-4 bg-${color}-500 text-white py-2 px-4 rounded shadow z-50`;
      toast.classList.remove('hidden');
      setTimeout(() => toast.classList.add('hidden'), 3000);
    }

    // helper functions for addEmployeeForm
      function toggleSpouseField() {
      const status = document.getElementById("maritalStatus").value;
      document.getElementById("spouseField").style.display = status === "Married" ? "block" : "none";
    }

    function toggleEditSpouseField() {
      const status = document.getElementById("editMaritalStatus").value;
      const spouseField = document.getElementById("editSpouseName");
      spouseField.style.display = status === "Married" ? "block" : "none";
    }

    function convertToDateInputFormat(dateStr) {
    if (!dateStr) return '';
    const [day, month, year] = dateStr.split('-');
    return `${year}-${month}-${day}`; // returns YYYY-MM-DD
    }

    function convertToDateToDDMMYYYY(dateStr) {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    return `${day}-${month}-${year}`; // returns DD-MM-YYYY
    }

    // Modal handling
    function openModal(emp) {

      document.getElementById('editModal').classList.remove('hidden');
      document.getElementById('editId').value = emp.id;
      document.getElementById('editname').value = emp.name;
      document.getElementById('editEmail').value = emp.email;
      document.getElementById('editPhone').value = emp.phone;
      document.getElementById('editDept').value = emp.department;
      document.getElementById('editJoin').value = convertToDateInputFormat(emp.joinDate);
      document.getElementById('editRole').value = emp.role;


      document.getElementById('editEmployeeId').value = emp.empId || '';
      document.getElementById('editUsername').value = emp.userName || '';
      document.getElementById('editDob').value = convertToDateInputFormat(emp.dob);
      document.getElementById('editGender').value = emp.gender || '';
      document.getElementById('editBloodGroup').value = emp.bloodGroup || '';
      document.getElementById('editNationality').value = emp.nationality || '';
      document.getElementById('editState').value = emp.state || '';
      document.getElementById('editCity').value = emp.city || '';
      document.getElementById('editAddress').value = emp.address || '';
      document.getElementById('editWorkLocation').value = emp.workLocation || '';
      document.getElementById('editFatherName').value = emp.fatherName || '';
      document.getElementById('editMaritalStatus').value = emp.maritalStatus || '';
      

      // Show/hide spouse name based on marital status
      const spouseField = document.getElementById('editSpouseName');
      if (emp.maritalStatus === 'Married') {
        spouseField.style.display = 'block';
        spouseField.value = emp.spouseName || '';
      } else {
        spouseField.style.display = 'none';
        spouseField.value = '';

      }

    }

    function closeModal() {
      document.getElementById('editModal').classList.add('hidden');
    }

    // Edit employee
    function editEmployee(id) {
      const emp = employees.find(e => e.id === id);
      openModal(emp);
    }

    // Update employee from modal
    
    document.getElementById('editEmployeeForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      const id = +document.getElementById('editId').value;

      const joinDate = document.getElementById('editJoin').value;
      const dob = document.getElementById('editDob').value

      const updatedEmp = {
        id,
        name: document.getElementById('editname').value,
        email: document.getElementById('editEmail').value,
        phone: document.getElementById('editPhone').value,
        department: document.getElementById('editDept').value,
        joinDate: convertToDateToDDMMYYYY(joinDate),
        empId: document.getElementById('editEmployeeId').value,
        userName: document.getElementById('editUsername').value,
        role : document.getElementById('editRole').value,
        dob: convertToDateToDDMMYYYY(dob),
        gender: document.getElementById('editGender').value,
        bloodGroup: document.getElementById('editBloodGroup').value,
        nationality: document.getElementById('editNationality').value,
        state: document.getElementById('editState').value,
        city: document.getElementById('editCity').value,
        address: document.getElementById('editAddress').value,
        workLocation: document.getElementById('editWorkLocation').value,
        maritalStatus: document.getElementById('editMaritalStatus').value,
        spouseName: document.getElementById('editSpouseName').value,
        fatherName: document.getElementById('editFatherName').value
      };
      const index = employees.findIndex(e => e.id === id);
      if (index !== -1) {
        const updatedEmpData = await editEmployeeFormData(updatedEmp);
        
        if(updatedEmpData)
        {
        employees[index] = updatedEmpData;
        closeModal();
        populateEmployees();
        showToast("Employee updated successfully");
        }
      }
    });
  
    async function editEmployeeFormData(employee)
    {
      let id = employee.id;
      try
      {
        const response = await fetch(`http://localhost:8080/admin/updateEmployee/${id}`,{
          method:"PUT",
          headers:{
            "Content-Type":"application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(employee)
        });

        if(!response.ok)
        {
          showToast("Failed to update","red");
          throw new Error("Failed to Update");
        }

        const data = await response.json();
        return data;
      }
      catch(error)
      {
        console.log(error.message);
      }
    }

    // add employee helper
       document.addEventListener("DOMContentLoaded", () => {
        const form = document.getElementById("addEmpForm");

        form.addEventListener("submit", function (e) {
          e.preventDefault();

          if (!form.checkValidity()) {
            form.reportValidity(); 
            return;
          }
          
          getEmployeeFormData();
        });
      });


      function checkValidDob(joindate, dob) 
      {
        if (joindate === dob) {
          return false;
        }

        // Convert strings to Date objects
        const dobDate = new Date(dob);
        const joinDate = new Date(joindate);

        // Calculate age at joining
        const ageAtJoining = joinDate.getFullYear() - dobDate.getFullYear();
        const m = joinDate.getMonth() - dobDate.getMonth();

        // Adjust age if the joining month/day is before birthday
        if (m < 0 || (m === 0 && joinDate.getDate() < dobDate.getDate())) {
          return ageAtJoining - 1 >= 21;
        }

        return ageAtJoining >= 21;
      }

      function isValidPassword(password) {
        const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
        return strongPasswordRegex.test(password);
      }

      // password protocol hints
      document.addEventListener("DOMContentLoaded", () => {
        const passwordInput = document.getElementById("password");
        const hint = document.getElementById("passwordHint");

        passwordInput.addEventListener("focus", () => {
          hint.style.display = "block";
        });

        passwordInput.addEventListener("blur", () => {
          hint.style.display = "none";
        });
      });

    
      // Add employee from form
      async function getEmployeeFormData() {

        event.preventDefault();

        let joinDate = document.getElementById('joiningDate').value;
        let dob = document.getElementById('dob').value;

        const isValid = checkValidDob(joinDate,dob);

        const dobError = document.getElementById('dob-error');
        
      if(!isValid)
      {
        dobError.style.display="block";
        return;
      }
      else
      {
        dobError.style.display="none";
      }

      const password = document.getElementById('password').value;

      const validPassword = isValidPassword(password);

      if(!validPassword)
      {
        const passwordError = document.getElementById('password-error');
        passwordError.style.display="block";

        dobError.addEventListener("focus", () => {
          passwordError.style.display = "none";
        });
        return;
      }

      const newEmp = {
        name: document.getElementById('empname').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        department: document.getElementById('department').value,
        joinDate: convertToDateInputFormat(joinDate),
        empId: document.getElementById('emp_id').value,
        userName: document.getElementById('username').value,
        password: password,
        role: document.getElementById('role').value,
        dob: convertToDateInputFormat(dob),
        gender: document.getElementById('gender').value,
        bloodGroup: document.getElementById('bloodGroup').value,
        nationality: document.getElementById('nationality').value,
        city: document.getElementById('city').value,
        state: document.getElementById('state').value,
        address: document.getElementById('address').value,
        workLocation: document.getElementById('workLocation').value,
        fatherName: document.getElementById('fatherName').value,
        maritalStatus: document.getElementById('maritalStatus').value,
        spouseName: document.getElementById('spouseName')?.value || ""
      };
      const savedEmp= await addEmployee(newEmp);
      if(savedEmp)
      {
      employees.push(savedEmp);
      document.querySelector('form').reset();  // reset form
      populateEmployees();  // refresh table
      }
    }

    async function addEmployee(employee)
    {
      try{

          const response = await fetch("http://localhost:8080/admin/addEmployee",{
            method:"POST",
            headers:{
              "Content-Type":"application/json",
              "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(employee)
          });

          if(!response.ok)
          {
            showToast("Failed to add Employee","red");
            throw new Error("failed to add student!");
          }

          const savedEmp = await response.json();
        
          if(response.ok)
          {
            showToast("Employee added successfully","green");
          }

          console.log("saved employee data : ",savedEmp);

          return savedEmp;
      }
      catch(error)
      {
        console.log(error.message);
      }
    }

    async function deleteEmployeeData(id)
    {
      try{

        const response = await fetch(`http://localhost:8080/admin/deleteEmployee/${id}`,{
          method: "DELETE",
          headers: {
            "Authorization": `Bearer ${token}`
          },
        });

        if(!response.ok)
        {
          showToast("Failed to delete employee","red");
          throw new Error("Failed to delete employee");
        }

        const res =  await response.text();
        return res;

      }
      catch(error)
      {
        console.log(error.message);
      }
    }

    let deleteTargetId = null;

    // Open delete confirmation modal
    function deleteEmployee(id) {
      deleteTargetId = id;
      document.getElementById('deleteModal').classList.remove('hidden');
    }

    // Confirm deletion from modal
    async function confirmDelete() {
      if (deleteTargetId !== null) {
        const message =  await deleteEmployeeData(deleteTargetId);
        await fetchEmployees()
        populateEmployees();
        showToast(`${message}`, "red");
        closeDeleteModal();
        deleteTargetId = null;
      }
    }

    // Close the modal
    function closeDeleteModal() {
      document.getElementById('deleteModal').classList.add('hidden');
      deleteTargetId = null;
    }

    function closeDeleteModalForAttendance() {
      document.getElementById('deleteModalForAttendance').classList.add('hidden');
      deleteTargetId = null;
    }

    // attendance section

    let attendanceRecords = [];

    let filteredRecords = [...attendanceRecords];

    async function fetchAttendanceRecords()
    {
      try {
        
        const response = await fetch("http://localhost:8080/admin/getAttendanceRecords",{
          headers: {"Authorization": `Bearer ${token}`}
        });

        if(!response.ok)
        {
          throw new Error("Failed to fetch attendance records");
        }

        const attendanceData = await response.json();

        attendanceRecords=attendanceData;
        filteredRecords = [...attendanceRecords];

      } catch (error) {
        console.log(error.message);
      }
    }

    // Renders the attendance table
    let currentlyEditingId = null;


    function renderAttendanceTable() {
      const tbody = document.getElementById("attendanceTable");
      tbody.innerHTML = "";

      if (filteredRecords.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-gray-500">No records found</td></tr>`;
        return;
      }

      const startIndex = (currentPage - 1) * recordsPerPage;
      const endIndex = startIndex + recordsPerPage;
      const paginatedRecords = filteredRecords.slice(startIndex, endIndex);

      paginatedRecords.forEach((record) => {
        const isEditing = currentlyEditingId === record.attendanceId;
        const row = document.createElement("tr");
        row.classList.add("hover:bg-gray-50");

        const badgeClass = record.attendanceStatus === "PRESENT"
          ? "bg-green-100 text-green-700"
          : "bg-red-100 text-red-700";

        row.innerHTML = `
      <td class="px-4 py-2">${record.attendanceId}</td>
      <td class="px-4 py-2 font-medium">${record.name}</td>
      <td class="px-4 py-2">${record.empId}</td>
      <td class="px-4 py-2">${record.date}</td>
      <td class="px-4 py-2">${record.time}</td>
      <td class="px-4 py-2">${record.department}</td>
      <td class="px-4 py-2">
        ${isEditing ? `
          <select id="statusSelect-${record.attendanceId}" class="border px-2 py-1 rounded text-sm">
            <option value="PRESENT" ${record.attendanceStatus === "PRESENT" ? "selected" : ""}>Present</option>
            <option value="ABSENT" ${record.attendanceStatus === "ABSENT" ? "selected" : ""}>Absent</option>
          </select>
        ` : `
          <span class="inline-block px-2 py-1 rounded text-xs font-semibold ${badgeClass}">
            ${record.attendanceStatus}
          </span>
        `}
      </td>
      <td class="px-4 py-2 text-center space-x-2">
        ${isEditing ? `
          <button onclick="saveEdit(${record.attendanceId})"
            class="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-green-600 bg-green-100 rounded hover:bg-green-200">
            <i data-lucide="save" class="w-4 h-4"></i> Save
          </button>
          <button onclick="cancelEdit()"
            class="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-gray-600 bg-gray-100 rounded hover:bg-gray-200">
            <i data-lucide="x" class="w-4 h-4"></i> Cancel
          </button>
        ` : `
          <button onclick="editRecord(${record.attendanceId})"
            class="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-blue-600 bg-blue-100 rounded hover:bg-blue-200">
            <i data-lucide="edit-2" class="w-4 h-4"></i> Edit
          </button>
          <button onclick="deleteRecord(${record.attendanceId})"
            class="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-red-600 bg-red-100 rounded hover:bg-red-200">
            <i data-lucide="trash-2" class="w-4 h-4"></i> Delete
          </button>
        `}
      </td>
    `;
        tbody.appendChild(row);
      });

      document.getElementById("pageNumber").textContent = currentPage;

      lucide.createIcons();
    }

    function editRecord(id) {
      currentlyEditingId = id;
      renderAttendanceTable();
    }

    function cancelEdit() {
      currentlyEditingId = null;
      renderAttendanceTable();
    }

     // Update attendance status
    async function saveEdit(id) {
      const select = document.getElementById(`statusSelect-${id}`);
      const newStatus = select.value;

      const record = attendanceRecords.find(r => r.attendanceId === id);
      if (record) {
        record.attendanceStatus = await updateAttendanceStatus(record.attendanceId,newStatus);
        currentlyEditingId = null;
        renderAttendanceTable();
        showToast(`Status updated to ${newStatus} for ${record.name}`, 'green');
      }
    }

    async function updateAttendanceStatus(a_id,attendanceStatus)
    {
      try {
        
        const response = await fetch(`http://localhost:8080/admin/updateAttendanceStatus/${a_id}`,{
          method: "PATCH",
          headers: {
            "Content-Type":"application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({"attendanceStatus":attendanceStatus})
        });

        if(!response.ok)
        {
          throw new Error("Failed to update attendance status");
        }

        const updatedStatus = await response.json();

        return updatedStatus;

      } catch (error) {
        console.log(error.message);
      }
    }

    // Delete attendance record

    let deleteRecordId = null;

    function deleteRecord(id) {
      deleteRecordId = id;
      document.getElementById('deleteModalForAttendance').classList.remove('hidden');
    }

    async function confirmDeleteForAttendance() {
      if (deleteRecordId !== null) {
        const message = await deleteAttendance(deleteRecordId);
        fetchAttendanceRecords();
        attendanceRecords = attendanceRecords.filter(rec => rec.attendanceId !== deleteRecordId);
        applyFilters(); // refresh view
        showToast(message, "red");
        closeDeleteModalForAttendance(); 
        deleteRecordId = null;
      }
    }

    async function deleteAttendance(a_id)
    {
      try{
      const response = await fetch(`http://localhost:8080/admin/deleteAttendance/${a_id}`,{
        method:"DELETE",
        headers: {"Authorization": `Bearer ${token}`},
      });

      if(!response.ok)
      {
        throw new Error("Failed to delete attendance record");
      }

      const message = await response.text();
     
      return message;
    }
    catch(error)
    {
      console.log(error.message);
    }
    }

    //pagination

    let currentPageOfAttendance = 1;
    const recordsPerPage = 10; 

    function nextPage() {
      const totalPages = Math.ceil(filteredRecords.length / recordsPerPage);
      if (currentPage < totalPages) {
        currentPage++;
        renderAttendanceTable();
      }
    }

    function prevPage() {
      if (currentPage > 1) {
        currentPage--;
        renderAttendanceTable();
      }
    }

    // Filter records based on input values
    function applyFilters() {
      const nameFilter = document.getElementById("searchName").value.toLowerCase();
      const dateFilter = document.getElementById("filterDate").value;
      const deptFilter = document.getElementById("filterDept").value;

      filteredRecords = attendanceRecords.filter(record => {
        const matchesName = record.name.toLowerCase().includes(nameFilter);
        const matchesDate = dateFilter ? record.date === dateFilter : true;
        const matchesDept = deptFilter ? record.department === deptFilter : true;
        return matchesName && matchesDate && matchesDept;
      });

      
      currentPage = 1;
      
      
      renderAttendanceTable();
    }

    //leave approval
      let leaveRequests = [];

      let filteredLeaveRequests = [...leaveRequests];
      let currentPageOfLeave = 1;
      const rowsPerPage = 10;

      async function fetchLeaveRecords(){

        try {
          
          const response = await fetch("http://localhost:8080/admin/getLeaveRecords",{
            headers:{"Authorization": `Bearer ${token}`}
          });

          if(!response.ok)
          {
            showToast("Failed to fetch leave records","red");
            throw new Error("Failed to fetch leave records!");
          }

          const data = await response.json();

          leaveRequests =data;
          filteredLeaveRequests = [...leaveRequests];
          

        } catch (error) {
          console.log(error.message);
        }
      }

      function getStatusBadgeClass(status) {
        switch (status) {
          case "APPROVED":
            return "bg-green-100 text-green-700";
          case "REJECTED":
            return "bg-red-100 text-red-700";
          default:
            return "bg-yellow-100 text-yellow-700";
        }
      }

      function renderLeaveTable() {
        const container = document.getElementById("leaveTableBody");
        container.innerHTML = "";

        const totalPages = Math.ceil(filteredLeaveRequests.length / rowsPerPage);
        const start = (currentPageOfLeave - 1) * rowsPerPage;
        const paginated = filteredLeaveRequests.slice(start, start + rowsPerPage);

        if (paginated.length === 0) {
          container.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-gray-500">No leave requests found</td></tr>`;
          renderPaginationControls(totalPages);
          return;
        }

        paginated.forEach((req) => {
          const row = document.createElement("tr");
          row.className = "border-b";
          row.innerHTML = `
            <td class="px-5 py-3">${req.leaveId}</td>
            <td class="px-5 py-3 font-medium">${req.name}</td>
             <td class="px-5 py-3">${req.empId}</td>
            <td class="px-5 py-3">${req.department}</td>
            <td class="px-5 py-3">${req.startDate} → ${req.endDate}</td>
            <td class="px-5 py-3">${req.leaveReason}</td>
            <td class="px-5 py-3">
              <span class="px-2 py-1 rounded text-xs font-medium inline-block ${getStatusBadgeClass(req.leaveStatus)}">
                ${req.leaveStatus}
              </span>
            </td>
            <td class="px-5 py-3 text-center space-x-2">
              ${req.leaveStatus === "PENDING"
                ? `<button onclick="updateLeaveStatus(${req.leaveId}, 'APPROVED')" class="bg-green-500 hover:bg-green-600 text-white px-3 py-1 text-xs rounded inline-flex items-center gap-1">
                    <i data-lucide="check-circle" class="w-4 h-4"></i> Approve
                  </button>
                  <button onclick="updateLeaveStatus(${req.leaveId}, 'REJECTED')" class="bg-red-500 hover:bg-red-600 text-white px-3 py-1 text-xs rounded inline-flex items-center gap-1">
                    <i data-lucide="x-circle" class="w-4 h-4"></i> Reject
                  </button>`
                : ""
              }
            </td>
          `;
          container.appendChild(row);
        });

        renderPaginationControls(totalPages);
        lucide.createIcons();
      }

      async function updateLeaveStatus(id, newStatus) {
        const request = leaveRequests.find(req => req.leaveId === id);
        if (request && newStatus==="APPROVED") {
          const message = await approveLeave(id);
          request.leaveStatus=newStatus;
          showToast(message,'green');
        }
        else
        {
          const message = await rejectLeave(id);
          request.leaveStatus=newStatus;
          showToast(message,'red');
        }

        applyLeaveFilters(true);
      }

      async function approveLeave(id) {

        try {
          
          const response = await fetch(`http://localhost:8080/admin/approveLeave/${id}`,
            {
              method: "PATCH",
              headers: {
                "Content-Type":"application/json",
                "Authorization": `Bearer ${token}`
              },
            });

          const message = await response.text();

          return message;

        } catch (error) {
          console.log(error.message);
        }
        
      }

      async function rejectLeave(id)
      {
          try {
            
            const response = await fetch(`http://localhost:8080/admin/rejectLeave/${id}`,
            {
              method: "PATCH",
              headers: {
                "Content-Type":"application/json",
                "Authorization": `Bearer ${token}`
              },
            });
          const message = await response.text();

          return message;

          } catch (error) {
            console.log(error.message);
          }
      }

      function applyLeaveFilters(keepPage = false) {
        const name = document.getElementById("leaveSearchName").value.toLowerCase();
        const date = document.getElementById("leaveSearchDate").value; 
        const dept = document.getElementById("leaveSearchDept").value;
        const status = document.getElementById("leaveSearchStatus").value;

        const formattedDate = convertToDateToDDMMYYYY(date);

        filteredLeaveRequests = leaveRequests.filter(req => {
          const matchName = req.name.toLowerCase().includes(name);
          const matchDate = date ? req.startDate <= formattedDate && req.endDate >= formattedDate : true;
          const matchDept = dept ? req.department === dept : true;
          const matchStatus = status ? req.leaveStatus === status : true;

          return matchName && matchDate && matchDept && matchStatus;
        });

        if(!keepPage)
        {
        currentPageOfLeave = 1;
        }
        renderLeaveTable();
      }

      function renderPaginationControls(totalPages) {
        const container = document.getElementById("leavePagination");
        container.innerHTML = "";

        if (totalPages <= 1) return;

        for (let i = 1; i <= totalPages; i++) {
          const btn = document.createElement("button");
          btn.textContent = i;
          btn.className = `px-3 py-1 mx-1 border text-sm rounded ${i === currentPageOfLeave ? 'bg-blue-900 text-white' : 'bg-white text-gray-700'}`;
          btn.onclick = () => {
            currentPageOfLeave = i;
            renderLeaveTable();
          };
          container.appendChild(btn);
        }
      }

      // Init render
      document.addEventListener("DOMContentLoaded", () => {
        applyLeaveFilters();
      });

    
    // toast section
    function showToast2(msg, type = 'success') {
      const toast = document.createElement("div");
      toast.className = `px-4 py-2 rounded shadow text-white ${type === 'success' ? 'bg-green-600' : 'bg-red-600'}`;
      toast.textContent = msg;
      document.getElementById("toastContainer").appendChild(toast);

      setTimeout(() => toast.remove(), 3000);
    }

    //news section start

    let newsUpdates = [];

    let editId = null;

    let deleteNewsId=null;

    async function fetchNews() {
        try {
          const response = await fetch('http://localhost:8080/admin/getNews',{
            headers:{ "Authorization":`Bearer ${token}`}
          });
          if (!response.ok) {
            throw new Error("Failed to fetch news");
          }

          const data = await response.json();
        
          newsUpdates = data.map(news => ({
            newsId: news.newsId,
            newsTitle: news.newsTitle,
            newsContent: news.newsContent,
            newsDate: news.newsDate,
            newsTag: news.newsTag
          }));

          renderNews();
        } catch (error) {
          console.error("Error fetching news:", error.message);
          showToast("Error fetching news", "error");
        }
    }


    document.addEventListener("DOMContentLoaded", fetchNews); 
    function renderNews() {
      const container = document.getElementById("newsContainer");
      container.innerHTML = "";

      if (newsUpdates.length === 0) {
        container.innerHTML = `<p class="text-gray-500 text-sm">No news added yet.</p>`;
        return;
      }

      newsUpdates.forEach(news => {
        const card = document.createElement("div");
        card.className = "bg-white rounded-lg shadow p-4 border hover:shadow-md transition";

        card.innerHTML = `
      <div class="flex justify-between items-center mb-2">
        <span class="text-sm text-gray-500">${news.newsDate}</span>
        <span class="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded">${news.newsTag}</span>
      </div>
      <h3 class="text-lg font-semibold">${news.newsTitle}</h3>
      <p class="text-sm text-gray-700 mt-1">${news.newsContent}</p>
      <div class="flex justify-end gap-2 mt-4">
        <button onclick="editNews(${news.newsId})"
          class="text-blue-600 text-sm hover:underline">Edit</button>
        <button onclick="openNewsDeleteModal(${news.newsId})"
          class="text-red-600 text-sm hover:underline">Delete</button>
      </div>
    `;

        container.appendChild(card);
      });
    }

    function openNewsModal() {
      document.getElementById("newsModal").classList.remove("hidden");
      resetNewsForm();
    }

    function closeNewsModal() {
      document.getElementById("newsModal").classList.add("hidden");
      resetNewsForm();
    }

    function openNewsDeleteModal(id)
    {
      const deleteModal = document.getElementById('deleteNewsModal');
      deleteModal.classList.remove('hidden');
      deleteNewsId=id;
    }

    function closeNewsDeleteModal()
    {
      const deleteModal = document.getElementById('deleteNewsModal');
      deleteModal.classList.add('hidden');
    }

    function resetNewsForm() {
      document.getElementById("newsModalTitle").textContent = "Add News";
      document.getElementById("newsId").value = "";
      document.getElementById("newsTitle").value = "";
      document.getElementById("newsContent").value = "";
      document.getElementById("newsDate").value = "";
      document.getElementById("newsTag").value = "";
      editId = null;
    }

    async function saveNews() {
      const title = document.getElementById("newsTitle").value.trim();
      const content = document.getElementById("newsContent").value.trim();
      const date = document.getElementById("newsDate").value;
      const tag = document.getElementById("newsTag").value.trim();

      if (!title || !content || !date || !tag) {
        showToast("Please fill all fields", "error");
        return;
      }

      if (editId !== null) {

        const updatedNews = 
        {
          newsId: editId,
          newsTitle: title,
          newsContent: content,
          newsDate: convertToDateToDDMMYYYY(date),
          newsTag: tag
        };

        const result = await updateNews(updatedNews);

            if(result) {
            fetchNews();
            showToast("News updated successfully");
            } 
            else
            {
            showToast("Failed to update news", "error");
            }
        }
        else 
        {
        
        const newNews = { 
          newsTitle:title, 
          newsContent:content,
          newsDate:convertToDateToDDMMYYYY(date),
          newsTag:tag 
        };

        const savedNews = await addNews(newNews);

        if(savedNews)
        {
        fetchNews();
        showToast("News added successfully");
        }
        else
        {
          showToast("Failed to add news","error");
        }
      }

      renderNews();
      closeNewsModal();
    }


    async function addNews(newsData)
    {

      try{
         const response = await fetch('http://localhost:8080/admin/addNews',
        {
          method: "POST",
          headers: {
            "Content-Type":"application/json",
            "Authorization":`Bearer ${token}`
          },
          body: JSON.stringify(newsData)
        }
      );

      if(!response.ok)
      {
        throw new Error("Failed to add news!");
      }

      const savedNews = await response.json();

      return savedNews;
    
    }
      catch(error){
        console.log(error.message)
        showToast("Error while saving news", "error");
        return null;
      };

    }

    async function updateNews(newsData)
    {
     
      try {
        
        const response = await fetch(`http://localhost:8080/admin/updateNews/${newsData.newsId}`,
          {
            method: "PUT",
            headers: {"Content-Type":"application/json",
              "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(newsData)
          });

          if(!response.ok)
          {
            throw new Error("Failed to update news!");
          }

         const message = await response.text();
        return true;
        
      } 
      catch (error) {
        console.log(error.message);
        showToast("Error while updating news", "error");
        return false;
      }

    }

    function editNews(id) {
      
      const news = newsUpdates.find(n => n.newsId === id);
      if (!news) return;

      openNewsModal();
      editId = id;
      document.getElementById("newsModalTitle").textContent = "Edit News";
      document.getElementById("newsTitle").value = news.newsTitle;
      document.getElementById("newsContent").value = news.newsContent;
      document.getElementById("newsDate").value = convertToDateInputFormat(news.newsDate);
      document.getElementById("newsTag").value = news.newsTag;
    }
 
    async function confirmNewsDelete() {
      if (deleteNewsId !== null) {
        const message =  await deleteNews(deleteNewsId);
        showToast(`${message}`, "red");
        fetchNews();
        closeNewsDeleteModal();
      }
    }

    async function deleteNews(id) {

        try {

          const response  = await fetch(`http://localhost:8080/admin/deleteNews/${id}`,{
            method: "DELETE",
            headers:{"Authorization": `Bearer ${token}`}
          });

          if(!response.ok)
          {
            throw new Error("Failed to delete news"); 
          }

            const resultMessage = await response.text();
            return resultMessage;
       
        } catch (error) {
          showToast("Failed to delete news","red");
        }      
    }

    //SalarySection

    let salaryData = [];
    let totalSalaryPaidThisMonthAndYear={};
    let highestAndLowestEarningDepartment={};
    let salaryStatusCount=[];
    let totalSalaryPaidCurrentMonthInPercentage=[];
    let stats={};
    let filteredData = [];

    function renderSalaryTable() {

      document.getElementById("totalMonthlySalary").textContent=`₹${totalSalaryPaidThisMonthAndYear.totalSalaryPaidThisMonth ?? 0}`;
      document.getElementById("totalYearSalary").textContent=`₹${totalSalaryPaidThisMonthAndYear.totalSalaryPaidThisYear ?? 0}`;
      document.getElementById("highestEarningDept").textContent=`₹${highestAndLowestEarningDepartment.highestEarningDepartment}`;
      document.getElementById("lowestEarningDept").textContent=`₹${highestAndLowestEarningDepartment.lowestEarningDepartment}`;
      document.getElementById("paymentDate").textContent=convertToDateToDDMMYYYY(stats.nextPaymentDate);
      
    
      //balance pie chart work is here

      const tbody = document.getElementById("salaryTableBody");
      tbody.innerHTML = "";

      salaryData.forEach(emp => {
        
        const row = document.createElement("tr");
        row.classList.add("border-t");

         const approveButton = emp.status === "PENDING"? 
         `<button onclick="approveSalary(${emp.id})" class="p-2 text-green-600 hover:underline text-sm">Approve</button>`
          : "";

        row.innerHTML = `
      <td class="px-4 py-3 font-medium">${emp.name}</td>
      <td class="px-4 py-3">${emp.department}</td>
      <td class="px-4 py-3">${emp.month}</td>
      <td class="px-4 py-3 font-semibold text-green-600">₹${emp.totalSalary}</td>
      <td class="px-4 py-3">
        <span class="px-2 py-1 text-xs rounded font-medium inline-block
        ${emp.status === "PAID" 
      ? "bg-green-100 text-green-700" 
      : emp.status === "PENDING" 
        ? "bg-yellow-100 text-yellow-700" 
        : "bg-red-100 text-red-700"}
          ">${emp.status}</span>
      </td>
      <td class="px-4 py-3 text-center">
        ${approveButton}
        <button onclick="openEditModal(${emp.id})" class="text-blue-600 hover:underline text-sm mr-2">Edit</button>
        <button onclick="deleteSalary(${emp.id})" class="text-red-600 hover:underline text-sm">Delete</button>
      </td>
    `
    ;
        tbody.appendChild(row);
      });

    }

    function toggleSalaryDetails(id) {
      const detailRow = document.getElementById(`salary-detail-${id}`);
      detailRow.classList.toggle("hidden");
    }

    function formatMonth(dateStr) {
      const date = new Date(dateStr);
      return date.toLocaleString("default", { month: "long", year: "numeric" });
    }

    async function getSalaryDash()
    {
      try {
        
        const response = await fetch("http://localhost:8080/admin/getSalaryDash",{
          method:"GET",
          headers:{"Authorization":`Bearer ${token}`}
        });

        if(!response.ok)
        {
          showToast("Failed to fetch salary dash data","red");
        }

        const data = await response.json();
         
          ({totalSalaryPaidThisMonthAndYear,
            highestAndLowestEarningDepartment,
            salaryStatusCount,
            totalSalaryPaidCurrentMonthInPercentage,
            salaryList : salaryData,
            ...stats}=data);

          filteredData = [...salaryData];
          
          renderSalaryTable();
          renderTable();
          renderSalaryChart();
          renderEmployeeChart();
      } catch (error) {
        console.error(error.message);
      }
    }

    function renderSalaryChart() {
      if (!salaryStatusCount?.length) {
        console.warn("No data for chart rendering");
        return;
      }

      const statusMap = { PAID: 0, PENDING: 0, UNPAID: 0 };
      salaryStatusCount.forEach(item => {
        if (statusMap.hasOwnProperty(item.status)) {
          statusMap[item.status] = item.salaryStatusCount;
        }
      });

      const options = getChartOptions(statusMap);
      const chartContainer = document.querySelector("#paymentDonutChart");

      if (!chartContainer) {
        console.error("Chart container not found");
        return;
      }

      const chart = new ApexCharts(chartContainer, options);
      chart.render();
    }


    async function deleteSalary(id) {
      
      let oldSalaryData = [...salaryData];

      salaryData = salaryData.filter( salary=> salary.id!==id);
      filteredData = [...salaryData];
      renderSalaryTable();
      renderTable();

      try {
        
        const response = await fetch(`http://localhost:8080/admin/deleteSalary/${id}`,{
          method:"DELETE",
          headers:{
            "Authorization":`Bearer ${token}`
          }
        });

        if(!response.ok)
        {
          showToast("Failed to delete salary","red");
        }

        showToast("Successfully deleted!","green");

      } catch (error) {
        salaryData=oldSalaryData;
        renderSalaryTable();
        renderTable();
        console.error(error.message);
      }
    }

    // Initial render
    renderSalaryTable();

    document.getElementById("salaryForm")?.addEventListener("submit", e=>
    {
      e.preventDefault();

      const salaryForm = e.target;
      const salaryFormData = new FormData(salaryForm);

      const empId = salaryFormData.get("empId");
      const basicPay = salaryFormData.get("basicPay");
      const hra = salaryFormData.get("hra");
      const allowances = salaryFormData.get("allowances");
      const deductions = salaryFormData.get("deductions");
      const paymentDate = salaryFormData.get("date");
      
      const salary = {
        empId,
        basicPay,
        hra,
        allowances,
        deductions,
        paymentDate
      } 
      
      addSalary(salary);
      closeSalaryModal(); 
      salaryForm.reset();
      renderSalaryTable();
      renderTable(); 
    }
    )

    async function addSalary(salary) {

      try {
        
        const response = await fetch(`http://localhost:8080/admin/addSalary`,
          {
            method: "POST",
            headers: {
              "Content-Type":"application/json",
              "Authorization":`Bearer ${token}`
            },
            body: JSON.stringify(salary)
          }
        );

        const data = await response.json();

      if(!response.ok)
      {
        showToast("Failed to add salary","red");
        return;
      }

      showToast("Salary added successfully","green");
      salaryData.push(data);
      filteredData=[...salaryData];
      renderSalaryTable();
      renderTable();

      } catch (error) {
        console.error(error.message);
      }
      
    }

    async function approveSalary(salary_id)
    {

      try {
        const index = salaryData.findIndex(salary => salary.id === salary_id);
        if (index === -1) {
          showToast("Salary not found", "red");
          return;
        }

        const oldStatus = salaryData[index].status;

        salaryData[index].status = "PAID";
        renderSalaryTable();
        renderTable();

        const response = await fetch(`http://localhost:8080/admin/approveSalary/${salary_id}`,{
          method:"PATCH",
          headers:{
            "Content-Type":"application/json",
            "Authorization":`Bearer ${token}`}
        });

        if(!response.ok)
        {
          salaryData[index].status = oldStatus;
          renderSalaryTable();
          renderTable();
          showToast(`Failed to approve salary for salary id : ${salary_id}`,"red");
          return;
        }

        const message = await response.text();
        showToast(message,"green");
        
      } catch (error) {
        console.error(error.message);
      }
    }

    async function updateSalary(data)
    {
      try {
        
        const response = await fetch("http://localhost:8080/admin/updateSalary",{
          method:"PUT",
          headers:{
            "Authorization":`Bearer ${token}`,
            "Content-Type":"application/json"
          },
          body: JSON.stringify(data)
        });

        const message = await response.text();

        if(!response.ok)
        {
          showToast(message,"red");
          return;
        }

        showToast(message,"green");

      } catch (error) {
        console.error(error.message);
      }
    }

    let editingId = null;

    function openEditModal(id) {
      const emp = salaryData.find(e => e.id === id);
      if (!emp) return;

      editingId = id;

      document.getElementById("salaryId").value = emp.id;
      document.getElementById("editName").value = emp.name;
      document.getElementById("editDepartment").value = emp.department;
      document.getElementById("editMonth").value = emp.month;
      document.getElementById("editBasic").value = emp.basicPay;
      document.getElementById("editHRA").value = emp.hra;
      document.getElementById("editAllowance").value = emp.allowances;
      document.getElementById("editDeduction").value = emp.deductions;

      // Calculate total
      const total = emp.basicPay + emp.hra + emp.allowances + emp.deductions;
      document.getElementById("editTotal").value = total;

      document.getElementById("editSalaryModal").classList.remove("hidden");
    }

    function closeEditModal() {
      document.getElementById("editSalaryModal").classList.add("hidden");
      editingId = null;
    }

    function recalculateTotal() {
      const basic = parseFloat(document.getElementById("editBasic").value) || 0;
      const hra = parseFloat(document.getElementById("editHRA").value) || 0;
      const allowance = parseFloat(document.getElementById("editAllowance").value) || 0;
      const deduction = parseFloat(document.getElementById("editDeduction").value) || 0;

      const total = basic + hra + allowance + deduction;
      document.getElementById("editTotal").value = total;
    }

    function saveSalary(event) {
      event.preventDefault();

      const id = parseInt(document.getElementById("salaryId").value);
      const basicPay = parseInt(document.getElementById("editBasic").value) || 0;
      const hra = parseInt(document.getElementById("editHRA").value) || 0;
      const allowances = parseInt(document.getElementById("editAllowance").value) || 0;
      const deductions = parseInt(document.getElementById("editDeduction").value) || 0;

      const totalSalary = basicPay + hra + allowances + deductions;

      const emp = salaryData.find(e => e.id === id);
      
      const updatedSalaryData ={
        id,
        basicPay,
        hra,
        allowances,
        deductions
      }

      if (emp) {
        emp.basicPay = basicPay;
        emp.hra = hra;
        emp.allowances = allowances;
        emp.deductions = deductions;
        emp.totalSalary = totalSalary;

        updateSalary(updatedSalaryData);
        renderSalaryTable();
        renderTable();
        closeEditModal();
      }
    }

    // Donut Chart: Payment Status
    const getChartOptions = (statusMap) => {
      return {
        series: [statusMap.PAID, statusMap.PENDING, statusMap.UNPAID],
        colors: ["#06923E", "#FFC107", "#B22222"],
        chart: {
          height: 290,
          width: "100%",
          type: "donut",
        },
        stroke: {
          colors: ["transparent"],
          lineCap: "",
        },
        plotOptions: {
          pie: {
            donut: {
              size: "80%",
              labels: {
                show: true,
                name: {
                  show: true,
                  fontFamily: "sans-serif",
                  offsetY: 20,
                },
                total: {
                  showAlways: true,
                  show: true,
                  label: "Total Number Of Employees",
                  fontFamily: "sans-serif",
                  fontSize: 13,
                  fontWeight: "bold",
                  formatter: function (w) {
                    const sum = w.globals.seriesTotals.reduce((a, b) => a + b, 0);
                    return sum + "";
                  },
                },
                value: {
                  show: true,
                  fontFamily: "sans-serif",
                  offsetY: -20,
                  formatter: function (value) {
                    return value + "";
                  },
                },
              },
            },
          },
        },
        grid: {
          padding: {
            top: -2,
          },
        },
        labels: ["Paid", "Pending", "Unpaid"],
        dataLabels: {
          enabled: false,
        },
        legend: {
          position: "bottom",
          fontFamily: "sans-serif",
        },
        yaxis: {
          labels: {
            formatter: function (value) {
              return value;
            },
          },
        },
        xaxis: {
          labels: {
            formatter: function (value) {
              return value;
            },
          },
          axisTicks: {
            show: false,
          },
          axisBorder: {
            show: false,
          },
        },
      };
    };

    function renderEmployeeChart() {
      const canvas = document.getElementById('employeePieChart');
      if (!canvas) {
        console.error("Chart container not found!");
        return;
      }

      if (!Array.isArray(totalSalaryPaidCurrentMonthInPercentage) || totalSalaryPaidCurrentMonthInPercentage.length === 0) {
        console.warn("No chart data available");
        return;
      }

      // 🧩 Dynamically map data by status name
      const statusMap = { PAID: 0, PENDING: 0, UNPAID: 0 };

      totalSalaryPaidCurrentMonthInPercentage.forEach(item => {
        if (statusMap.hasOwnProperty(item.status)) {
          statusMap[item.status] = item.percentage;
        }
      });

      // 🧩 Chart.js configuration
      const ctx = canvas.getContext('2d');
      new Chart(ctx, {
        type: 'pie',
        data: {
          labels: [
            `Paid (${statusMap.PAID}%)`,
            `Pending (${statusMap.PENDING}%)`,
            `Unpaid (${statusMap.UNPAID}%)`
          ],
          datasets: [{
            data: [statusMap.PAID, statusMap.PENDING, statusMap.UNPAID],
            backgroundColor: ['#096B68', '#fbbf24', '#CB0404'],
            borderColor: '#ffffff',
            borderWidth: 2
          }]
        },
        options: {
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'right',
              labels: {
                color: '#374151'
              }
            }
          }
        }
      });
    }

    function updateCountdown() {
      
      const targetDate = new Date(`${stats.nextPaymentDate}T00:00:00`).getTime();
      const now = new Date().getTime();
      const difference = targetDate - now;

      const countdownEl = document.getElementById("salaryCountdown");

      if (!countdownEl) return;

      if (difference <= 0) {
        countdownEl.innerText = "Payment due today!";
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      countdownEl.innerText = `${days}d ${hours}h ${minutes}m ${seconds}s`;
    }


    updateCountdown(); // Initial call
    setInterval(updateCountdown, 1000); // Update every second

    function openSalaryModal() {
      document.getElementById('salaryModal').classList.remove('hidden');
    }

    function closeSalaryModal() {

      document.getElementById('salaryModal').classList.add('hidden');
    }

    // Optional: Close modal when clicking outside it
    window.addEventListener('click', function (e) {
      const modal = document.getElementById('salaryModal');
      if (e.target === modal) {
        closeSalaryModal();
      }
    });


let perPage = 10;
let currentSalaryPage = 1;
let sortConfig = { key: null, direction: 'asc' };

const nameInput = document.getElementById('salarySearchName');
const dateInput = document.getElementById('salarySearchDate');
const deptSelect = document.getElementById('salarySearchDept');
const statusSelect = document.getElementById('salarySearchStatus');
const tableBody = document.getElementById('salaryTable');
const paginationContainer = document.getElementById('salaryPagination');

function init() {
  populateDeptOptions();
  populateStatusOptions();

  // Event listeners for search inputs
  nameInput.addEventListener('input', () => applyFilters(1));
  dateInput.addEventListener('change', () => applyFilters(1));
  deptSelect.addEventListener('change', () => applyFilters(1));
  statusSelect.addEventListener('change', () => applyFilters(1));

  // Setup sorting on table headers
  const table = tableBody.closest('table');
  const headers = table.querySelectorAll('th');
  const keyMap = ['name', 'department', 'month', 'status'];
  headers.forEach((th, idx) => {
    if (idx < keyMap.length) {
      th.style.cursor = 'pointer';
      th.addEventListener('click', () => toggleSort(keyMap[idx]));
    }
  });

  applyFilters();
}

function populateDeptOptions() {
  const departments = ["IT","Finance","Sales","HR","Marketing","Administration"
    ,"Production","Customer Service","Research Development","Procurement"];
  deptSelect.innerHTML = '<option value="">All Departments</option>' +
    departments.map(d => `<option value="${d}">${d}</option>`).join('');
}

function populateStatusOptions() {
  const statuses = ['Paid', 'Unpaid', 'Pending'];
  statusSelect.innerHTML = '<option value="">All Statuses</option>' +
    statuses.map(s => `<option value="${s.toLowerCase()}">${s}</option>`).join('');
}

function applyFilters(page = 1) {
  currentSalaryPage = page;

  const nameFilter = nameInput.value.trim().toLowerCase();
  const dateFilter = dateInput.value ? new Date(dateInput.value) : null;
  const deptFilter = deptSelect.value.trim().toLowerCase();
  const statusFilter = statusSelect.value.trim().toLowerCase();

  filteredData = salaryData.filter(item => {
    // Name filter
    if (nameFilter && !item.name.toLowerCase().includes(nameFilter)) return false;

    // Department filter
    if (deptFilter && item.department.toLowerCase() !== deptFilter) return false;

    // Status filter
    if (statusFilter && item.status.toLowerCase() !== statusFilter) return false;

    // Date filter (match month & year)
    if (dateFilter) {
      const [monthName, year] = item.month.split(' ');
      const itemMonth = new Date(`${monthName} 1, ${year}`);
      if (
        itemMonth.getMonth() !== dateFilter.getMonth() ||
        itemMonth.getFullYear() !== dateFilter.getFullYear()
      ) return false;
    }

    return true;
  });

  if (sortConfig.key) {
    sortData(sortConfig.key, sortConfig.direction);
  }

  renderTable();
  renderPagination();
}

function sortData(key, direction) {
  filteredData.sort((a, b) => {
    let valA = a[key];
    let valB = b[key];

    if (key === 'month') {
      valA = new Date('1 ' + valA);
      valB = new Date('1 ' + valB);
    } else {
      valA = valA.toString().toLowerCase();
      valB = valB.toString().toLowerCase();
    }

    if (valA < valB) return direction === 'asc' ? -1 : 1;
    if (valA > valB) return direction === 'asc' ? 1 : -1;
    return 0;
  });
}

function toggleSort(key) {
  if (sortConfig.key === key) {
    sortConfig.direction = sortConfig.direction === 'asc' ? 'desc' : 'asc';
  } else {
    sortConfig.key = key;
    sortConfig.direction = 'asc';
  }
  applyFilters(currentSalaryPage);
}

function renderTable() {
  const start = (currentSalaryPage - 1) * perPage;
  const pageItems = filteredData.slice(start, start + perPage);

  if (!pageItems.length) {
    tableBody.innerHTML = '<tr><td colspan="6" class="text-center py-3">No records found</td></tr>';
    return;
  }

  tableBody.innerHTML = "";

  pageItems.forEach(emp => {
    // Main row
    const row = document.createElement("tr");
    row.classList.add("border-t");

    const approveButton = emp.status === "PENDING"? 
         `<button onclick="approveSalary(${emp.id})" class="p-2 text-green-600 hover:underline text-sm">Approve</button>`
          : "";
    row.innerHTML = `
      <td class="px-4 py-3 font-medium">${emp.name}</td>
      <td class="px-4 py-3">${emp.department}</td>
      <td class="px-4 py-3">${emp.month}</td>
      <td class="px-4 py-3 font-semibold text-green-600">₹${emp.totalSalary}</td>
      <td class="px-4 py-3">
        <span class="px-2 py-1 text-xs rounded font-medium inline-block 
        ${emp.status === "PAID" ? "bg-green-100 text-green-700" : 
        emp.status === "PENDING"? "bg-yellow-100 text-yellow-700" 
        : "bg-red-100 text-yellow-700"}">${emp.status}</span>
      </td>
      <td class="px-4 py-3 text-center">
        ${approveButton}
        <button onclick="openEditModal(${emp.id})" class="text-blue-600 hover:underline text-sm mr-2">Edit</button>
        <button onclick="deleteSalary(${emp.id})" class="text-red-600 hover:underline text-sm">Delete</button>
      </td>
    `;
    tableBody.appendChild(row);

    // Hidden detail row
    const detailRow = document.createElement("tr");
    detailRow.id = `salary-detail-${emp.id}`;
    detailRow.classList.add("hidden", "bg-gray-50");
    detailRow.innerHTML = `
      <td colspan="6" class="px-6 py-4">
        <div class="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm text-gray-700">
          <p><strong>Name:</strong> ${emp.name}</p>
          <p><strong>Department:</strong> ${emp.department}</p>
          <p><strong>Month:</strong> ${emp.month}</p>
          <p><strong>Total:</strong> ₹${emp.totalSalary}</p>
          <p><strong>Basic Pay:</strong> ₹${emp.basicPay}</p>
          <p><strong>HRA:</strong> ₹${emp.hra.toLocaleString()}</p>
          <p><strong>Allowance:</strong> ₹${emp.allowances.toLocaleString()}</p>
          <p><strong>Deductions:</strong> ₹${emp.deductions.toLocaleString()}</p>
        </div>
      </td>
    `;
    tableBody.appendChild(detailRow);
  });
}

function renderPagination() {
  const totalPages = Math.ceil(filteredData.length / perPage);
  if (totalPages <= 1) {
    paginationContainer.innerHTML = '';
    return;
  }

  let html = `<button class="page-btn px-3 py-1 mr-2 border rounded" onclick="changeSalaryPage(${Math.max(1, currentSalaryPage-1)})">Prev</button>`;
  for (let p = 1; p <= totalPages; p++) {
    html += `<button class="page-btn px-3 py-1 mr-2 border rounded ${p===currentSalaryPage ? 'bg-blue-900 text-white' : ''}" onclick="changeSalaryPage(${p})">${p}</button>`;
  }
  html += `<button class="page-btn px-3 py-1 border rounded" onclick="changeSalaryPage(${Math.min(currentSalaryPage+1, totalPages)})">Next</button>`;
  paginationContainer.innerHTML = html;
}

function changeSalaryPage(page) {
  currentSalaryPage = page;
  renderTable();
  renderPagination();
}

// Initialize after DOM ready
document.addEventListener('DOMContentLoaded', init);